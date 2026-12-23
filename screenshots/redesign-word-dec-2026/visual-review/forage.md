# Forage grading observation

Normal seed 1, 0 ms remaining. The following stage answer lights 36/36 cells at 14 words and a letter value of 210. The server awards **200** but returns **isCorrect = false**. The first 29 words in the longer run used for the gallery reach 192/192 and **isCorrect = true** at the same score.

The lit-board branch of src/lib/duel/wordHunt.server.ts uses scoreForageLit for the score and a separate comparison of word points against par for correctness. Here that comparison is 99 against 192. This can suppress a success effect that relies on the verdict. This visual pass leaves that decision and historic grading unchanged.

Reproduce with gradeAnswer on the Normal seed 1 wordhunt deal and the encoded answer below.

```text
ABSCESS:24-25-18-19-14-20-27,UNBUCKLE:23-17-11-4-5-10-9-14,SPELLERS:20-15-14-9-16-21-28-27,LUCKLESS:9-4-5-10-16-21-20-27,BUCKLERS:11-4-5-10-16-21-28-27,ABRASIVE:31-25-30-24-18-12-6-1,LIRE:34-35-28-21,BANS:25-31-32-27,IRON:35-29-22-17,APEX:8-15-21-26,COEVAL:19-13-7-2-3-9,LESSORS:16-21-20-27-22-28-33,UNBUCKLES:23-17-11-4-5-10-9-14-20,ABRASIVES:31-25-30-24-18-12-6-1-0
```
