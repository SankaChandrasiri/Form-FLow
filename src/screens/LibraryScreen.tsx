import React from 'react';
import ExerciseList from '../components/ExerciseList';
import { Top } from '../components/ui';

export default function LibraryScreen({ openExercise }: { openExercise(id: string): void }) {
  return <ExerciseList remember onPick={openExercise} header={<Top title="Exercises" sub="Each one has a 3D demo you can turn, slow down and step through." />} />;
}
