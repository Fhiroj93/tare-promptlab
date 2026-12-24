/** Processor time of this test process in milliseconds. Other programs that keep the computer busy do not count. */
export function processorTime(): number {
  const { user, system } = process.cpuUsage();
  return (user + system) / 1000;
}
