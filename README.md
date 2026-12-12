# ML Engineer · Interview Prep

An interactive guide for preparing for an ML Engineer interview, written for someone coming from Full Stack development with an Electrical Engineering degree.

**Open it:** https://amit12-tech.github.io/ml-interview/

## What's inside
- **Math:** Linear Algebra Basics, Linear Algebra for ML, Calculus and Optimization, Probability and Statistics
- **Machine Learning:** fundamentals, classic algorithms, evaluation metrics, deep learning and Transformers, MLOps
- **Systems:** backend at scale, Kafka, Temporal
- **ML System Design:** a framework and three full worked examples

Every chapter has explanations, live simulations, numeric exercises with checking, open interview questions with model answers, and a quiz.
Plus: a timed mock interview with self-rating, and a randomized final exam. Progress is saved in the browser.

## Structure
- `index.html`: styles and page shell
- `app.js`: engine (routing, quizzes, exercises, mock interview). Run `G.selfTest()` in the console to check the content.
- `content/chNN-*.js`: one chapter per file, including its simulations.

Run locally: `python3 -m http.server` and open http://localhost:8000
