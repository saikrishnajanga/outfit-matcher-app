interface SkinTone {
  id: string;
  name: string;
  color: string;
}

const SKIN_TONES: SkinTone[] = [
  { id: 'fair', name: 'Fair', color: '#FCEFE1' },
  { id: 'light', name: 'Light', color: '#F3CFB3' },
  { id: 'medium', name: 'Medium', color: '#E5B18A' },
  { id: 'tan', name: 'Tan', color: '#B37E55' },
  { id: 'dark', name: 'Dark', color: '#7E4C33' },
  { id: 'deep', name: 'Deep', color: '#4D2919' },
];

interface SkinTonePickerProps {
  selected: string;
  onChange: (id: string) => void;
}

export function SkinTonePicker({ selected, onChange }: SkinTonePickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="label-caps">Identity Palette</span>
      <div className="flex gap-3">
        {SKIN_TONES.map((tone) => (
          <button
            key={tone.id}
            title={tone.name}
            onClick={() => onChange(tone.id)}
            className={`w-6 h-6 rounded-full border transition-luxury ${
              selected === tone.id ? 'ring-1 ring-white/60 ring-offset-2 ring-offset-bg scale-110 shadow-lg' : 'border-white/10 hover:scale-105'
            }`}
            style={{ backgroundColor: tone.color }}
          />
        ))}
      </div>
    </div>
  );
}
