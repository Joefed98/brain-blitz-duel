-- Stage 12's art pass, A4 (Joe, 6 Dec 2026, docs/art/final-position.md): the 28 items still withdrawn since the
-- cosmetics review (20261116800000_catalogue_withdrawn.sql) whose studio redraws Joe has approved come back: sold and
-- given again as before the withdrawal (economy.restore_item, logged in economy.admin_log, which also gives each to
-- everyone it was owed to while withdrawn). The app draws their redraws from the same change. One line an item.
-- Additive only: nothing is deleted, no price or ownership changes. After it, nothing from the review stays withdrawn.

SELECT economy.restore_item('card-art.tier.top-500', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.diamond-plate', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.neon-skyline', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.frost', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.royal', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.joulz-navy', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.static', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('frame.founding', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.top-500', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.championship', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-spark', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-charge', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-volt', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-surge', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-storm', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-lightning', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-top-500', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('name-colour.electric-orange', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('name-colour.neon-cyan', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('name-colour.neon-pink', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('name-colour.neon-red', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('celebration.spotlight', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A1)');
SELECT economy.restore_item('celebration.shockwave', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A1)');
SELECT economy.restore_item('celebration.circuit-overload', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A1)');
SELECT economy.restore_item('avatar-accessory.neon-bolt', 'Joe, 6 Dec 2026: redrawn and approved (stage 12)');
SELECT economy.restore_item('reaction.retro-arcade', 'Joe, 6 Dec 2026: redrawn and approved (stage 12)');
SELECT economy.restore_item('reaction.spark', 'Joe, 6 Dec 2026: redrawn and approved (stage 12)');
SELECT economy.restore_item('reaction.zap', 'Joe, 6 Dec 2026: redrawn and approved (stage 12)');
