import type { SVGProps } from 'react';

export const Icons = {
  logo: (props: SVGProps<SVGSVGElement>) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 2a5 5 0 0 0-5 5c0 1.873.913 3.53 2.28 4.502A6.002 6.002 0 0 0 3 17.618V20h18v-2.382a6.002 6.002 0 0 0-6.28-5.116A4.993 4.993 0 0 0 17 7a5 5 0 0 0-5-5z" fill="hsl(var(--primary))" />
      <path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5z" fill="hsl(var(--accent))" stroke="hsl(var(--accent-foreground))" strokeOpacity="0.5"/>
       <path d="M10.5 9.5a.5.5 0 0 1 0-1h3a.5.5 0 0 1 0 1h-3zm0 2a.5.5 0 0 1 0-1h3a.5.5 0 0 1 0 1h-3zm0 2a.5.5 0 0 1 0-1h3a.5.5 0 0 1 0 1h-3z" fill="hsl(var(--accent-foreground))" stroke="hsl(var(--accent-foreground))"/>
    </svg>
  ),
};
