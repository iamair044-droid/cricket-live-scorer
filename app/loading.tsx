import { Spinner } from '@/components/ui/spinner';

export default function Loading() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-lg items-center justify-center px-4">
        <Spinner className="h-7 w-7" />
      </div>
    </div>
  );
}
