import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-[14px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-gold",
  {
    variants: {
      variant: {
        gold: "bg-gold px-6 py-3 uppercase tracking-[0.025em] text-navy hover:bg-gold-bright",
        outline: "border border-white/30 px-5 py-2 text-white hover:border-gold",
        ghost: "px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white",
        danger: "border border-red-400/60 px-5 py-2 text-red-300 hover:bg-red-500/10",
      },
      size: { default: "", sm: "px-4 py-1.5 text-[13px]" },
    },
    defaultVariants: { variant: "gold", size: "default" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, type = "button", ...props }, ref) => (
  <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
));
Button.displayName = "Button";

export { buttonVariants };
