-- The network key counts an IPv6 address by its /64 (load and safety audit L11, Dec 2026). Non-destructive: it replaces
-- one function and adds one. An IPv6 home or host normally holds a whole /64 (18 billion billion addresses), so a key
-- on the whole address let one caller step round every per-network limit, the new-guest limit included, by changing the
-- last 64 bits. public.network_of reads an address exactly as the server's networkOf (src/lib/duel/rateLimit.server.ts;
-- network-key-check proves they agree): IPv6 as its first four groups, zero-padded and lower case, then "::/64"; IPv4,
-- or IPv4 written as IPv6 (::ffff:a.b.c.d), as the IPv4 address; anything else as it came. The key is still the first 16
-- bytes of SHA-256('duelz-ip:' || that), so IPv4 keys are unchanged; the address itself is never stored.

CREATE OR REPLACE FUNCTION public.network_of(p_address text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_raw text;
  v_halves text[];
  v_head text[] := '{}';
  v_tail text[] := '{}';
  v_last text;
  v_quad int[];
  v_groups text[];
  v_fill int;
  v_all int[] := '{}';
  v_word text;
BEGIN
  IF p_address IS NULL THEN
    RETURN NULL;
  END IF;
  v_raw := regexp_replace(regexp_replace(lower(btrim(p_address)), '^\[|\]$', '', 'g'), '%.*$', '');
  IF v_raw ~ '^\d{1,3}(\.\d{1,3}){3}$' THEN
    RETURN v_raw;
  END IF;
  IF position(':' IN v_raw) = 0 OR v_raw !~ '^[0-9a-f:.]+$' THEN
    RETURN p_address;
  END IF;
  v_halves := string_to_array(v_raw, '::');
  IF array_length(v_halves, 1) > 2 THEN
    RETURN p_address;
  END IF;
  IF v_halves[1] <> '' THEN
    v_head := string_to_array(v_halves[1], ':');
  END IF;
  IF array_length(v_halves, 1) = 2 AND v_halves[2] <> '' THEN
    v_tail := string_to_array(v_halves[2], ':');
  END IF;
  -- An IPv4 tail ("64:ff9b::1.2.3.4") is two groups.
  IF array_length(v_halves, 1) = 2 THEN
    v_last := v_tail[cardinality(v_tail)];
  ELSE
    v_last := v_head[cardinality(v_head)];
  END IF;
  IF v_last IS NOT NULL AND position('.' IN v_last) > 0 THEN
    IF v_last !~ '^\d+\.\d+\.\d+\.\d+$' THEN
      RETURN p_address;
    END IF;
    v_quad := string_to_array(v_last, '.')::int[];
    IF v_quad[1] > 255 OR v_quad[2] > 255 OR v_quad[3] > 255 OR v_quad[4] > 255 THEN
      RETURN p_address;
    END IF;
    v_groups := ARRAY[to_hex((v_quad[1] << 8) | v_quad[2]), to_hex((v_quad[3] << 8) | v_quad[4])];
    IF array_length(v_halves, 1) = 2 THEN
      v_tail := v_tail[1:cardinality(v_tail) - 1] || v_groups;
    ELSE
      v_head := v_head[1:cardinality(v_head) - 1] || v_groups;
    END IF;
  END IF;
  v_fill := 8 - cardinality(v_head) - cardinality(v_tail);
  IF (array_length(v_halves, 1) = 2 AND v_fill < 1) OR (array_length(v_halves, 1) = 1 AND v_fill <> 0) THEN
    RETURN p_address;
  END IF;
  FOREACH v_word IN ARRAY v_head || v_tail LOOP
    IF v_word !~ '^[0-9a-f]{1,4}$' THEN
      RETURN p_address;
    END IF;
  END LOOP;
  FOREACH v_word IN ARRAY v_head LOOP
    v_all := v_all || ('x' || lpad(v_word, 8, '0'))::bit(32)::int;
  END LOOP;
  v_all := v_all || array_fill(0, ARRAY[v_fill]);
  FOREACH v_word IN ARRAY v_tail LOOP
    v_all := v_all || ('x' || lpad(v_word, 8, '0'))::bit(32)::int;
  END LOOP;
  -- An IPv4 address written as IPv6 (::ffff:a.b.c.d) is that IPv4 address.
  IF v_all[1] = 0 AND v_all[2] = 0 AND v_all[3] = 0 AND v_all[4] = 0 AND v_all[5] = 0 AND v_all[6] = 65535 THEN
    RETURN (v_all[7] >> 8) || '.' || (v_all[7] & 255) || '.' || (v_all[8] >> 8) || '.' || (v_all[8] & 255);
  END IF;
  RETURN lpad(to_hex(v_all[1]), 4, '0') || ':' || lpad(to_hex(v_all[2]), 4, '0') || ':' ||
         lpad(to_hex(v_all[3]), 4, '0') || ':' || lpad(to_hex(v_all[4]), 4, '0') || '::/64';
END;
$$;
REVOKE ALL ON FUNCTION public.network_of(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.network_of(text) TO service_role;

CREATE OR REPLACE FUNCTION public.network_key(p_address text)
RETURNS uuid
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT (substr(h, 1, 8) || '-' || substr(h, 9, 4) || '-' || substr(h, 13, 4) || '-' || substr(h, 17, 4) || '-' ||
          substr(h, 21, 12))::uuid
    FROM (SELECT encode(sha256(convert_to('duelz-ip:' || public.network_of(p_address), 'UTF8')), 'hex') AS h) x;
$$;
REVOKE ALL ON FUNCTION public.network_key(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.network_key(text) TO service_role;
