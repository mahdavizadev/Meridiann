import type { LibMessage } from "./catalog-types";

/** Public-domain quotations with their authors. */
const CLASSIC = `We suffer more often in imagination than in reality.|Seneca
Everywhere means nowhere.|Seneca
No longer talk about the kind of man that a good man ought to be, but be such.|Marcus Aurelius
No great thing is created suddenly.|Epictetus
The things we have to learn before we can do them, we learn by doing them.|Aristotle
Great works are performed not by strength, but perseverance.|Samuel Johnson
Little strokes fell great oaks.|Benjamin Franklin
Diligence is the mother of good luck.|Benjamin Franklin
Lost time is never found again.|Benjamin Franklin
Chance favours only the prepared mind.|Louis Pasteur
To study books without patients is not to go to sea at all.|William Osler
Nothing is so fatiguing as the eternal hanging on of an uncompleted task.|William James
They can because they think they can.|Virgil
He who has begun has half done.|Horace
Dripping water hollows out a stone.|Ovid
Great things are done by a series of small things brought together.|Vincent van Gogh
Our main business is not to see what lies dimly at a distance, but to do what lies clearly at hand.|Thomas Carlyle`;

const ORIGINAL = `Your future patients are on the other side of this page.
Start before you feel ready. Ready arrives late.
One honest hour beats a perfect plan.
Today's pages are tomorrow's calm.
You do not need a great day. You need a counted one.
The exam is large. The next question is small.
Tired is allowed. Quitting on a tired thought is optional.
Every wrong answer today is one you can fix before it counts.
Show up small, but show up.
The person who passes is built on ordinary days.
Discipline is a promise kept when nobody is checking.
A slow page understood is still progress.
Open the book. Momentum can meet you there.
You have learned hard things before. This is the next one.
Do not bargain with the clock. Begin.
Confidence follows evidence. Go collect some.
Ten minutes now is worth more than an hour imagined.
The plan bends. The goal stays.
Missed yesterday? Today is not damaged.
Read it, close it, say it. Then you own it.
Your pace is yours. Keep it moving.
Hard topics shrink when you keep visiting them.
Finish one block before judging the whole day.
Effort compounds quietly.
Rest on purpose, then return on purpose.
Be the doctor who did not skip the boring chapter.
A review done today saves a relearn next month.
Progress rarely feels dramatic while it is happening.
The goal is not to know everything. It is to know more than yesterday.
Protect the first hour. It sets the rest.
You are not behind your worth. Only your list.
Make the next step so small you cannot refuse it.
Stay with the question a little longer.
What you repeat, you keep.
Courage can look like opening Anki again.
The mountain does not care about your mood. Take the step.
Good doctors were once unsure students who kept going.
Finish strong enough to start again tomorrow.
Your attention is the scarce part. Spend it well.
Nobody sees this hour. It still counts.`;

const rows = [
  ...CLASSIC.split("\n").map((line) => line.split("|").join(" — ")),
  ...ORIGINAL.split("\n"),
];

export const QUOTES: LibMessage[] = rows.map((text, i) => ({
  id: `q${String(i + 1).padStart(3, "0")}`,
  category: "perspective",
  phases: [],
  tone: 50,
  short: text.length <= 60,
  timeOfDay: "anytime",
  text,
}));
