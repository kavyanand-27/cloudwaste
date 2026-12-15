import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#0B111C] text-[#E8EDF5] flex flex-col items-center justify-center p-6 text-center">
      <span className="font-mono-tabular text-xs text-[#56C7DF] mb-2">ERROR 404</span>
      <h1 className="text-2xl font-bold mb-2">Route Not Found</h1>
      <p className="text-sm text-[#94A3B8] mb-6 max-w-md">
        The requested CloudWaste console route does not exist.
      </p>
      <Button as={Link} to="/" variant="primary" size="md">
          Return to Home
        </Button>
    </div>
  );
}
