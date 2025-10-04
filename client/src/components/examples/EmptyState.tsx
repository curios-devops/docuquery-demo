import EmptyState from '../EmptyState';

export default function EmptyStateExample() {
  return (
    <EmptyState
      onQuestionClick={(question) => console.log('Question clicked:', question)}
    />
  );
}
