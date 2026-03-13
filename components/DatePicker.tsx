"use client";

interface DatePickerProps {
  date: Date;
  onChange: (date: Date) => void;
}

export function DatePicker({ date, onChange }: DatePickerProps) {
  const value = date.toISOString().slice(0, 10);
  return (
    <label className="flex items-center gap-2 text-sm">
      Date
      <input
        type="date"
        className="rounded-md border border-indigo-300/40 bg-indigo-950/70 px-2 py-2 text-indigo-100"
        value={value}
        onChange={(event) => {
          const [year, month, day] = event.target.value.split("-").map(Number);
          onChange(new Date(year, (month ?? 1) - 1, day ?? 1));
        }}
      />
    </label>
  );
}
