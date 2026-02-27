"use client";

import dynamic from "next/dynamic";

export const ThemeToggler = dynamic(() => import("./theme-button"), {
    ssr: false,
    loading: () => <div className="w-6 h-6" />,
});
