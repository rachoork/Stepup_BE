export interface DesignQuestionSeed {
  id: string;
  title: string;
  category: 'HLD' | 'LLD' | 'DB' | 'TD' | 'STAR';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  description: string;
}

export interface DsaQuestionSeed {
  externalId: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  patterns: string[];
  tags: string[];
  problemDescription: string;
  inputDescription: string;
  outputDescription: string;
  constraints: string;
  hints: string;
  sampleExamples: string[];
  testCaseInputs: string[];
  testCaseOutputs: string[];
  importantNotes: string;
  timeComplexity: string | null;
  spaceComplexity: string | null;
  memoryComplexity: string | null;
}
