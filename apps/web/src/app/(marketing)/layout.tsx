import { LoadingGate } from "@/components/landing/LoadingGate";
import { LenisProvider } from "@/components/motion/LenisProvider";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LoadingGate>
      <LenisProvider>{children}</LenisProvider>
    </LoadingGate>
  );
}
