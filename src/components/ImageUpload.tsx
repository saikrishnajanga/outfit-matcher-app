import { Upload, X } from 'lucide-react';
import { useState, useRef } from 'react';

interface ImageUploadProps {
  label: string;
  image: string | null;
  onImageChange: (image: string | null) => void;
}

export function ImageUpload({ label, image, onImageChange }: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => onImageChange(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <span className="label-caps">{label}</span>
      <div
        className={`file-upload-zone h-36 ${isDragging ? 'border-gold bg-gold/5' : ''} ${image ? 'border-solid border-white/10' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files[0];
          handleFile(file);
        }}
        onClick={() => !image && fileInputRef.current?.click()}
      >
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
        
        {image ? (
          <div className="relative w-full h-full group">
            <img src={image} alt={label} className="w-full h-full object-cover rounded opacity-80 group-hover:opacity-100 transition-opacity" />
            <button
              onClick={(e) => {
                e.stopPropagation();
                onImageChange(null);
              }}
              className="absolute top-2 right-2 p-1 bg-black/60 hover:bg-black text-white rounded-full shadow-sm transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-gray-500">
            <Upload className="w-4 h-4" />
            <p className="text-[10px] tracking-widest uppercase opacity-60">Source Asset</p>
          </div>
        )}
      </div>
    </div>
  );
}
