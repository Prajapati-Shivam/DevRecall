import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

const buttonVariants = cva("button", {
  variants: { variant: { primary: "button-primary", outline: "button-outline", ghost: "button-ghost" } },
  defaultVariants: { variant: "outline" },
})

export function Button({ asChild, variant, className, ...props }: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : "button"
  return <Component className={buttonVariants({ variant, className })} {...props} />
}
