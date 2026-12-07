/**
 * Runs at most `concurrency` tasks at once, in submission order (rule.md §7: 3 images
 * analysed in parallel; uploads use the same cap).
 */
export function createLimiter(concurrency: number) {
  let active = 0
  const waiting: (() => void)[] = []

  function next() {
    if (active >= concurrency) return
    const start = waiting.shift()
    if (start) {
      active += 1
      start()
    }
  }

  return function run<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      waiting.push(() => {
        task()
          .then(resolve, reject)
          .finally(() => {
            active -= 1
            next()
          })
      })
      next()
    })
  }
}
