import SampleQuestions from '../SampleQuestions';

export default function SampleQuestionsExample() {
  return (
    <div className="p-4">
      <SampleQuestions
        onQuestionClick={(question) => console.log('Question clicked:', question)}
      />
    </div>
  );
}
