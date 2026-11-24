// Lets a function keep working after it has replied to Discord (Discord wants an answer within 3 seconds).
import { waitUntil } from '@vercel/functions';

let runner = (promise) => waitUntil(promise);

export function runInBackground(promise) {
  runner(promise);
}

/** Tests swap this in so they can await background work. */
export function setBackgroundRunner(fn) {
  runner = fn;
}
