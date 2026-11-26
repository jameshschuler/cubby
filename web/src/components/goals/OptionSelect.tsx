import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface SelectOption<T extends string> {
  value: T | null;
  label: string;
  disabled?: boolean;
}

interface OptionSelectProps<T extends string> {
  id?: string;
  label?: string;
  value: T | null;
  options: SelectOption<T>[];
  onValueChange: (value: T | null) => void;
}

export function OptionSelect<T extends string>({
  id,
  label,
  value,
  options,
  onValueChange,
}: OptionSelectProps<T>) {
  return (
    <Select items={options} value={value} onValueChange={onValueChange}>
      <SelectTrigger id={id} aria-label={label} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value ?? 'none'} value={option.value} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
