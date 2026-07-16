"use client";

import { useEffect, useState } from "react";
import { isMobileDevice } from "@/lib/platform";

/** Client-side mobile detection. Starts false to match SSR, then updates. */
export function useIsMobileDevice(): boolean {
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    setMobile(isMobileDevice());
  }, []);

  return mobile;
}
