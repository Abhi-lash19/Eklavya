# Eklavya

I built Eklavya to help me learn any topic in an easy way and remember it later.

It is a skill for AI coding tools like Claude Code and Antigravity. It turns the AI into a personal teacher. The teacher does not just hand me the answer. It makes me guess first, shows me how the idea works, asks me to explain it back, and tests me again after a few days.

## Why I built it

When I ask an AI to explain something, I get a long answer. While reading it, a question comes to my mind. By the time I finish reading, I have forgotten the question.

So in Eklavya:

- I get one small idea at a time.
- I can park a question and get the answer later.
- I see how things work, not only read about them.
- New ideas are compared with things I already know.
- Old ideas come back, so I don't forget them.

## Set it up

1. Get the project:

   ```
   git clone https://github.com/Abhi-lash19/Eklavya.git
   ```

2. Open the `Eklavya` folder in Claude Code or Antigravity. Open this folder itself, not the folder above it.
3. Install [Node.js](https://nodejs.org) if you don't have it. It checks each lesson page before you see it. Without it, lessons still open in a normal browser.
4. Open `learner.md`. It describes me, so replace it with what **you** know. The teacher uses it to pick comparisons you will understand.

## Use it

There is only one command: `/learn`.

| I want to | I type |
|---|---|
| Understand one idea | `/learn what is a webhook` |
| Learn a big subject | `/learn Spanish for a work trip` |
| Prepare for an exam | `/learn Claude architect certification` |
| Revise what is due today | `/learn` |

## Examples

### 1. Learn one small idea

I type:

```
/learn what is a webhook
```

The teacher asks me a few quick guesses, then explains the idea with a comparison from my own work. For a system or a flow, it can also open a lesson page I can play with. At the end, I explain the idea in my own words.

### 2. Learn a big subject

I type:

```
/learn Claude architect certification
```

The teacher helps me pick one clear goal, such as "pass a practice exam in 30 days". It sorts the subject into what to learn first and what can wait. Then it starts the first lesson.

For an exam, I put the official exam guide in `topics/<topic>/sources/` first, so the lessons follow the real exam.

### 3. Come back the next day

I type:

```
/learn
```

A full session takes about 30 minutes:

| Time | What I do |
|---|---|
| First 5 minutes | Answer questions on old ideas |
| Next 15 minutes | Learn one new idea |
| Last 10 minutes | Mixed practice, or my own project |

Each idea comes back after 1, 3, 7, 14 and 30 days. If I get one wrong, it comes back the next day.

### 4. Practise without getting the answer too early

```
Me:       /learn drill me on HTTP status codes, just text
Teacher:  Your system sends POST /orders, and the other system creates the
          order right away. Which status code should it send back?
Me:       200? Just tell me the answer.
Teacher:  Close. 200 says "success", but not that something new now exists.
          Which 2xx code says that?
```

After three real tries, it shows the answer and gives me a new question.

## Things I can say during a lesson

| I say | What happens |
|---|---|
| "show me" | It makes a visual lesson page |
| "just text" | It stays in the chat |
| "test me" | Five questions from memory |
| "drill" | One problem at a time, with small hints |
| "mix" | Different kinds of problems, shuffled |
| "let me explain it" | I teach, and it finds the weak spots |
| "check my work" | It scores my real work and shows one thing to fix |

## Lesson pages

Some lessons open as a page. I made two that you can try now. Download them, or open them from the project folder in your browser:

- `examples/how-an-mcp-tool-call-works.html`: send a message through a system, then see what happens when something breaks
- `examples/why-a-queue-fills-up.html`: move the sliders until the queue overflows

How a lesson page works:

1. Answer the guesses. A wrong guess is fine.
2. Play with the picture.
3. If a question comes to mind, type it in the **Question in your head?** box and keep going.
4. Explain the idea in your own words.
5. Press **Copy my report** and paste it into the chat. The teacher answers your questions and plans what to review.

## What is where

| Place | What it holds |
|---|---|
| `learner.md` | What I know and how I like to learn |
| `topics/<topic>/` | My plan, progress and lessons, created as I learn |
| `topics/<topic>/sources/` | Exam guides and PDFs. These stay on my computer, not on GitHub |
| `examples/` | Two finished lessons |
| `.agents/skills/learn/` | The teacher: its rules and the lesson page design |
| `.claude/skills/learn/` | A small pointer, so Claude Code finds the same teacher |

## Credit

The learning method comes from "How to Learn Anything 10x Faster in 2027 (Using AI)" by Alex Prompter ([@alex_prompter](https://x.com/alex_prompter), [aisuperpowers.co](https://www.aisuperpowers.co)). I wrote it here in my own words and added my own changes. The file `.agents/skills/learn/method.md` shows which rules come from the guide and which ones I added. This project is not connected to the author.
