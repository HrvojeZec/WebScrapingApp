// The DOM build passes ReactDOM.flushSync, so `navigate(to, { flushSync: true })` commits at once
import { RouterProvider } from "react-router/dom";
import { Providers } from "./providers";
import { router } from "./router/router";

export function App() {
  return (
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  );
}
