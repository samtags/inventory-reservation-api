let stepCounter = 0;

export function resetSteps() {
  stepCounter = 0;
}

export function step(label: string, data?: unknown) {
  stepCounter += 1;
  const header = `\n[STEP ${stepCounter}] ${label}`;
  console.log(header);
  if (data !== undefined) {
    console.log(JSON.stringify(data, null, 2));
  }
}

export function note(label: string) {
  console.log(`\n--- ${label} ---`);
}

export function expectation(label: string) {
  console.log(`  ✓ ${label}`);
}
