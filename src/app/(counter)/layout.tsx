import { Strip } from "@/components/site/strip";

/** Every page where the small scale stands on a counter at the bottom of the window. */
export default function CounterLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {children}
      <Strip />
    </>
  );
}
