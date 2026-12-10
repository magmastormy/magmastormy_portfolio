import { Butterfly } from "@/components/butterfly/Butterfly";
import { Route } from "@/components/butterfly/Route";
import { Ripples } from "@/components/water/Ripples";

/** About and Projects: reading pages with the flying butterfly menu. The home page is the table. */
export default function PagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* the page is still water: things that land on it make ripples */}
      <Ripples />
      {/* lives in the layout so it stays on screen and flies between pages */}
      <Butterfly />
      {/* the route it has flown, down the right margin */}
      <Route />
      {children}
    </>
  );
}
