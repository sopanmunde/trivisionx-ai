'use client'

import * as React from 'react'
import { CircleXIcon, SearchIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Kbd } from '@/components/ui/kbd'
import { cn } from '@/lib/utils'

export interface SearchInputProps
  extends Omit<React.ComponentProps<'input'>, 'type' | 'onChange'> {
  value: string
  onValueChange: (value: string) => void
  onChange?: React.ChangeEventHandler<HTMLInputElement>
  shortcut?: string
  showIcon?: boolean
  groupClassName?: string
  endSlot?: React.ReactNode
}

/**
 * Search input with instant clear control and optional keyboard shortcut badge (shadcnstudio input-36 / input-37).
 */
const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onValueChange,
      onChange,
      shortcut,
      showIcon = true,
      groupClassName,
      className,
      endSlot,
      disabled,
      ...props
    },
    ref
  ) => {
    const localRef = React.useRef<HTMLInputElement>(null)

    const setRefs = React.useCallback(
      (node: HTMLInputElement | null) => {
        localRef.current = node
        if (typeof ref === 'function') ref(node)
        else if (ref) ref.current = node
      },
      [ref]
    )

    const handleClear = () => {
      onValueChange('')
      localRef.current?.focus()
    }

    return (
      <InputGroup className={cn('bg-background', groupClassName)}>
        {showIcon && (
          <InputGroupAddon align="inline-start">
            <SearchIcon className="size-3.5 text-muted-foreground" />
          </InputGroupAddon>
        )}
        <InputGroupInput
          ref={setRefs}
          type="search"
          value={value}
          disabled={disabled}
          onChange={(e) => {
            onValueChange(e.target.value)
            onChange?.(e)
          }}
          className={cn(
            '[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none [&::-webkit-search-results-button]:appearance-none [&::-webkit-search-results-decoration]:appearance-none',
            className
          )}
          {...props}
        />
        {(value || shortcut || endSlot) && (
          <InputGroupAddon align="inline-end" className="gap-1.5">
            {value && !disabled && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleClear}
                className="text-muted-foreground hover:text-foreground size-6 hover:bg-transparent"
                aria-label="Clear search"
              >
                <CircleXIcon className="size-3.5" />
              </Button>
            )}
            {endSlot}
            {shortcut && <Kbd>{shortcut}</Kbd>}
          </InputGroupAddon>
        )}
      </InputGroup>
    )
  }
)
SearchInput.displayName = 'SearchInput'

export { SearchInput }
