"use client";
import * as React from "react";
import { format, parseISO, isValid } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerProps extends Omit<
  React.ComponentPropsWithoutRef<typeof Button>,
  "value" | "onChange"
> {
  /** ISO date string "YYYY-MM-DD" (drop-in for <input type="date">). */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

// forwardRef + prop spread so it can sit inside a <FormControl> (Slot wires id/aria/ref onto the trigger).
const DatePicker = React.forwardRef<React.ElementRef<typeof Button>, DatePickerProps>(
  ({ value, onChange, placeholder = "Pick a date", className, ...props }, ref) => {
    const parsed = value ? parseISO(value) : undefined;
    const selected = parsed && isValid(parsed) ? parsed : undefined;

    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button
            ref={ref}
            type="button"
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !selected && "text-muted-foreground",
              className,
            )}
            {...props}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {selected ? format(selected, "PPP") : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selected}
            onSelect={(d) => onChange(d ? format(d, "yyyy-MM-dd") : "")}
            defaultMonth={selected}
            autoFocus
          />
        </PopoverContent>
      </Popover>
    );
  },
);
DatePicker.displayName = "DatePicker";

export { DatePicker };
