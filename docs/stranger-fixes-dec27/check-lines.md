# Check lines waiting for Joe's yes (27 Dec 2026)

These four checks held the old age or invitation rule. The lines are **not changed yet**, so the checks fail until Joe says yes. No assertion is removed.

## 1. `scripts/first-impressions-check.tsx`: an invitation no longer uses up the first game

Old:

```ts
  check(!later, `after a first open through ${path}, the front door never shows it`);
```

New:

```ts
  if (/^\/(duel|c)\/|^\/challenge|^\/\?ref=share/.test(path)) check(later, `after a first open through the invitation ${path}, the front door still offers it`);
  else check(!later, `after a first open through ${path}, the front door never shows it`);
```

Five links flip (a room, a one-game link, a challenge, two shared links). The other six keep the old line.

## 2. `scripts/welcome-check.ts`: the same rule, in a browser

Old:

```ts
      ok(new URL(page.url()).pathname === "/" && (await page.locator("[data-welcome]").count()) === 0, `${tag}: and the welcome never follows ${path}`);
```

New (`owed` is true for `/duel/ABCD` and `/challenge?code=K7QM2X` only):

```ts
      if (owed) ok(await page.waitForSelector("[data-welcome]", { timeout: 30_000 }).then(() => true, () => false), `${tag}: and the welcome is still offered after the invitation ${path}`);
      else ok(new URL(page.url()).pathname === "/" && (await page.locator("[data-welcome]").count()) === 0, `${tag}: and the welcome never follows ${path}`);
```

## 3. `scripts/accounts-check.ts`: 18, not 13

Old:

```ts
    check(young.ok === false && young.reason === "under13" && /keep playing as a guest/.test(young.message), `under 13: refused kindly (${young.message})`);
```

New:

```ts
    check(young.ok === false && young.reason === "under13" && /18 or over/.test(young.message), `under 13: refused kindly (${young.message})`);
```

Old:

```ts
    const teen = await signUp(JO, tok.jo, "jo@example.com", "Jo_Teen", dob, 7);
```

New: 16 is refused (a new assertion), then the account is set up as one made before the rule, so every under-18 assertion after it still runs:

```ts
    const young = await call(account.startSignUpFn, { method: "email", dateOfBirth: dob, username: "Jo_Teen" }, tok.jo);
    check(young.ok === false && young.reason === "under13" && /18 or over/.test(young.message), "13–17: a new account is refused");
    const made = await signUp(JO, tok.jo, "jo@example.com", "Jo_Teen", adultDob, 7);
    q(`SET session_replication_role = replica; UPDATE public.profiles SET date_of_birth = DATE '${dob}' WHERE user_id = '${JO}'`);
    const teen = { made: await call(account.completeSignUpFn, { username: "Jo_Teen", dateOfBirth: dob, colour: 7, country: "FR" }, made.token) };
```

## 4. `scripts/account-flow-check.ts`: what a refused phone is told

Old:

```ts
    check(text.includes("You can keep playing as a guest"), "refused kindly: you can keep playing as a guest");
    await page.getByRole("button", { name: "Keep playing" }).click();
    check(true, "back to playing as a guest");
```

New:

```ts
    check(text.includes("You need to be 18 or over to play the Joulz beta"), "refused kindly: 18 or over");
    await page.getByRole("button", { name: "Back" }).last().click();
    check(true, "back to the app");
```

## Changed already, because they only follow a new screen

- `scripts/account-flow-check.ts`: two taps on "Make a new player", for the new "No player uses this email" screen.
- `scripts/nav-check.ts`: one line naming `/privacy`.
- `scripts/safe-area-harness.tsx`, `scripts/safe-area-server.ts`, `scripts/rated-fixture.tsx`: the test page draws the new screens. No assertion is in them.
