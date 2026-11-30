'use client'

import * as React from 'react'
import { EyeIcon, EyeOffIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import { cn } from '@/lib/utils'

export interface PasswordInputProps
  extends Omit<React.ComponentProps<'input'>, 'type'> {
  groupClassName?: string
}

/**
 * Password / credential input with show-hide visibility toggle based on shadcnstudio input-26.
 */
const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, groupClassName, disabled, ...props }, ref) => {
    const [isVisible, setIsVisible] = React.useState(false)

    return (
      <InputGroup className={cn('bg-background', groupClassName)}>
        <InputGroupInput
          ref={ref}
          type={isVisible ? 'text' : 'password'}
          disabled={disabled}
          className={className}
          {...props}
        />
        <InputGroupAddon align="inline-end">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled}
            onClick={() => setIsVisible((prev) => !prev)}
            className="text-muted-foreground hover:text-foreground size-7 rounded-l-none hover:bg-transparent"
            aria-label={isVisible ? 'Hide value' : 'Show value'}
          >
            {isVisible ? (
              <EyeOffIcon className="size-3.5" />
            ) : (
              <EyeIcon className="size-3.5" />
            )}
          </Button>
        </InputGroupAddon>
      </InputGroup>
    )
  }
)
PasswordInput.displayName = 'PasswordInput'

export { PasswordInput }
