import { AppHeader } from "@/components/app/AppHeader";

/** Signed-in pages share the app header. The landing page has its own nav. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppHeader />
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
