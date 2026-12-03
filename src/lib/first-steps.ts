// "Primeros pasos" de una cuenta. Sin dependencias de servidor.

export type StepsDone = {
  photo: boolean;
  follow: boolean;
  share: boolean;
  capsule: boolean;
};

export type Step = keyof StepsDone;

export function pendingSteps(done: StepsDone) {
  return (Object.keys(done) as Step[]).filter((step) => !done[step]);
}
