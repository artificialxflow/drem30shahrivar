'use client';

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';

interface SessionPhotoUploadProps {
  classId: string;
  hideActions?: boolean;
  onPhotoChange?: (url: string | null, contentType: string | null) => void;
}

export const SessionPhotoUpload: React.FC<SessionPhotoUploadProps> = ({
  classId,
  hideActions = false,
  onPhotoChange,
}) => {
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [uploadedContentType, setUploadedContentType] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isImage = uploadedContentType?.startsWith('image/') ?? false;

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    setIsUploading(true);
    setError(null);
    const file = acceptedFiles[0];

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('classId', classId);

      const response = await fetch('/api/upload/session-photo', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'خطا در آپلود');
      }

      const data = await response.json();
      const nextUrl = data.url as string;
      const nextType = (data.contentType ?? file.type) as string;
      setUploadedUrl(nextUrl);
      setUploadedContentType(nextType);
      setUploadedFileName(file.name);
      onPhotoChange?.(nextUrl, nextType);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e?.message || 'خطا در آپلود');
    } finally {
      setIsUploading(false);
    }
  }, [classId, onPhotoChange]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'application/pdf': ['.pdf'],
    },
    maxSize: 5 * 1024 * 1024, // 5MB
    multiple: false,
  });

  const removeFile = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setUploadedUrl(null);
    setUploadedContentType(null);
    setUploadedFileName(null);
    onPhotoChange?.(null, null);
  };

  return (
    <div className="flex flex-col h-full">
      {!hideActions && (
        <>
          <h3 className="text-center font-bold text-gray-700 text-sm mb-1">آپلود عکس/فایل جلسه</h3>
          <p className="text-center text-[10px] text-gray-400 mb-4">شامل لوگو و متن سرفصل هر درس؛ تصویر یا PDF</p>
        </>
      )}

      <label
        {...getRootProps()}
        className={`flex-1 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all group p-4 overflow-hidden min-h-0 ${
          isDragActive
            ? 'border-primary bg-blue-50/30'
            : 'border-gray-200 hover:bg-blue-50/30 hover:border-primary'
        } ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input {...getInputProps()} disabled={isUploading} />

        {isUploading ? (
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2" />
            <p className="text-xs text-gray-600">در حال آپلود...</p>
          </div>
        ) : uploadedUrl ? (
          <div className="w-full h-full flex flex-col min-h-0 relative">
            {isImage ? (
              <div className="flex-1 min-h-[140px] flex items-center justify-center overflow-hidden rounded-lg bg-gray-50">
                <img src={uploadedUrl} alt="Preview" className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg" />
              </div>
            ) : (
              <div className="flex-1 min-h-[100px] flex flex-col items-center justify-center gap-2 text-gray-600">
                <span className="material-icons-round text-5xl text-primary">description</span>
                <p className="text-xs font-medium truncate max-w-full px-2" title={uploadedFileName ?? undefined}>{uploadedFileName ?? 'فایل'}</p>
              </div>
            )}
            {!hideActions && (
            <div className="flex items-center justify-center gap-3 mt-2 flex-shrink-0">
              <a
                href={uploadedUrl}
                download={uploadedFileName ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
              >
                <span className="material-icons-round text-sm">download</span>
                دانلود
              </a>
              <button
                type="button"
                onClick={removeFile}
                className="text-xs font-medium text-red-600 hover:underline flex items-center gap-1"
              >
                <span className="material-icons-round text-sm">delete</span>
                حذف
              </button>
            </div>
            )}
          </div>
        ) : (
          <div className="text-center">
            <span className="material-icons-round text-6xl text-gray-200 mb-3 group-hover:text-primary transition-colors">add_to_photos</span>
            <p className="text-sm font-bold text-gray-500 group-hover:text-primary transition-colors">کلیک برای آپلود</p>
            <p className="text-[10px] text-gray-400 mt-1 uppercase">PNG, JPG, GIF, PDF</p>
          </div>
        )}
      </label>

      {error && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-600">
          {error}
        </div>
      )}
    </div>
  );
};

