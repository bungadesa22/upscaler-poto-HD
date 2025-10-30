import React, { useState, useCallback } from 'react';
import { enhanceImage } from './services/geminiService';

type OperationMode = 'tingkatkan' | 'restorasi' | 'warnai';

const filters = [
  { name: 'Original', value: 'none' },
  { name: 'Sepia', value: 'sepia(0.8)' },
  { name: 'Skala Abu-abu', value: 'grayscale(1)' },
  { name: 'Antik', value: 'sepia(0.5) contrast(1.1) brightness(0.9)' },
  { name: 'Cerah', value: 'saturate(1.5) contrast(1.1)' },
];

const SparkleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v2.586l1.707-1.707a1 1 0 111.414 1.414L12.414 8H15a1 1 0 110 2h-2.586l1.707 1.707a1 1 0 11-1.414 1.414L11 11.414V14a1 1 0 11-2 0v-2.586l-1.707 1.707a1 1 0 11-1.414-1.414L7.586 10H5a1 1 0 110-2h2.586L5.793 6.293a1 1 0 011.414-1.414L9 6.414V4a1 1 0 011-1zM10 0a2 2 0 00-2 2v.5a.5.5 0 01-1 0V2a2 2 0 00-2 2v.5a.5.5 0 01-1 0V4a2 2 0 00-2 2h.5a.5.5 0 010 1H0a2 2 0 002 2v-.5a.5.5 0 011 0V10a2 2 0 002 2v-.5a.5.5 0 011 0V12a2 2 0 002 2h-.5a.5.5 0 010 1H4a2 2 0 00-2 2v.5a.5.5 0 01-1 0V18a2 2 0 002 2h.5a.5.5 0 010 1H6a2 2 0 002 2v-.5a.5.5 0 011 0V20a2 2 0 002-2v-.5a.5.5 0 011 0V18a2 2 0 002-2h-.5a.5.5 0 010-1H20a2 2 0 00-2-2v.5a.5.5 0 01-1 0V10a2 2 0 00-2-2v.5a.5.5 0 01-1 0V8a2 2 0 00-2-2h.5a.5.5 0 010-1H16a2 2 0 00-2-2v-.5a.5.5 0 01-1 0V2a2 2 0 00-2-2z" clipRule="evenodd" />
  </svg>
);

const ChangeImageIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5M20 20v-5h-5M4 20h5v-5M20 4h-5v5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 9l-6 6m0-6l6 6" />
  </svg>
);

const App: React.FC = () => {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [enhancedImageUrl, setEnhancedImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<OperationMode>('restorasi');
  const [selectedFilter, setSelectedFilter] = useState<string>('Original');

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setOriginalFile(file);
      setOriginalImageUrl(URL.createObjectURL(file));
      setEnhancedImageUrl(null);
      setError(null);
      setSelectedFilter('Original');
    }
  };

  const handleProcessImage = useCallback(async () => {
    if (!originalFile) return;

    setIsLoading(true);
    setError(null);
    setEnhancedImageUrl(null);
    setSelectedFilter('Original');

    try {
      const enhancedImageBase64 = await enhanceImage(originalFile, mode);
      setEnhancedImageUrl(`data:image/png;base64,${enhancedImageBase64}`);
    } catch (err) {
      console.error(err);
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Terjadi kesalahan yang tidak diketahui. Silakan coba lagi.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [originalFile, mode]);

  const resetState = () => {
    setOriginalFile(null);
    setOriginalImageUrl(null);
    setEnhancedImageUrl(null);
    setIsLoading(false);
    setError(null);
    setSelectedFilter('Original');
  };
  
  const handleDownload = () => {
    if (!enhancedImageUrl) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      alert('Gagal membuat kanvas untuk mengunduh gambar.');
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = enhancedImageUrl;

    img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        
        const currentFilterCss = filters.find(f => f.name === selectedFilter)?.value || 'none';
        ctx.filter = currentFilterCss;
        
        ctx.drawImage(img, 0, 0);

        const dataUrl = canvas.toDataURL('image/png');
        
        const link = document.createElement('a');
        link.href = dataUrl;
        const fileName = originalFile?.name.replace(/\.[^/.]+$/, "") || "enhanced_image";
        const operationSuffix = `_${mode}`;
        const filterSuffix = selectedFilter !== 'Original' ? `_${selectedFilter.toLowerCase().replace(/\s/g, '_')}` : '';
        link.download = `${fileName}${operationSuffix}${filterSuffix}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    img.onerror = () => {
        setError("Gagal memuat gambar yang ditingkatkan untuk diunduh.");
    };
  };

  const currentFilterCss = filters.find(f => f.name === selectedFilter)?.value || 'none';

  return (
    <div className="bg-slate-50 min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-5xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-sky-600">AI Peningkat Foto HD</h1>
          <p className="mt-2 text-lg text-slate-600">
            Ubah foto buram, lama, dan berkualitas rendah menjadi Ultra HD yang jernih.
          </p>
        </header>

        {!originalImageUrl ? (
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-8 flex flex-col items-center justify-center h-96">
            <h2 className="text-2xl font-bold text-slate-700 mb-4">Unggah Foto Anda</h2>
            <p className="text-slate-500 mb-8 text-center">Pilih gambar untuk memulai proses restorasi AI.</p>
            <label htmlFor="file-upload" className="cursor-pointer bg-sky-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-sky-700 transition-colors duration-300 shadow-md">
              Pilih Gambar
            </label>
            <input id="file-upload" type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
          </div>
        ) : (
          <main className="bg-white rounded-xl shadow-lg border border-slate-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-600">Mode Operasi:</span>
                <div className="flex rounded-md bg-slate-100 p-1">
                  <button 
                    onClick={() => setMode('tingkatkan')}
                    className={`px-3 py-1 text-sm font-medium rounded transition-colors ${mode === 'tingkatkan' ? 'bg-sky-600 text-white shadow' : 'text-slate-500 hover:bg-slate-200'}`}
                  >
                    Tingkatkan HD
                  </button>
                  <button 
                    onClick={() => setMode('restorasi')}
                    className={`px-3 py-1 text-sm font-medium rounded transition-colors ${mode === 'restorasi' ? 'bg-sky-600 text-white shadow' : 'text-slate-500 hover:bg-slate-200'}`}
                  >
                    Restorasi Foto
                  </button>
                   <button 
                    onClick={() => setMode('warnai')}
                    className={`px-3 py-1 text-sm font-medium rounded transition-colors ${mode === 'warnai' ? 'bg-sky-600 text-white shadow' : 'text-slate-500 hover:bg-slate-200'}`}
                  >
                    Warnai Foto
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleProcessImage}
                  disabled={isLoading}
                  className="flex items-center justify-center bg-green-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-green-600 transition-colors duration-300 disabled:bg-green-300 disabled:cursor-not-allowed"
                >
                  <SparkleIcon />
                  {isLoading ? 'Memproses...' : 'Mulai Proses AI'}
                </button>
                <button 
                  onClick={resetState}
                  className="flex items-center justify-center bg-slate-200 text-slate-700 font-semibold py-2 px-4 rounded-lg hover:bg-slate-300 transition-colors duration-300"
                >
                  <ChangeImageIcon />
                  Ganti Gambar
                </button>
              </div>
            </div>

            {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative mb-4" role="alert">{error}</div>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-200 rounded-lg p-2 bg-slate-50">
                <h3 className="text-center font-bold text-slate-700 mb-2">Gambar Asli</h3>
                <div className="aspect-w-1 aspect-h-1 bg-slate-200 rounded-md overflow-hidden">
                  <img src={originalImageUrl} alt="Original" className="w-full h-full object-contain" />
                </div>
              </div>
              <div className="border border-slate-200 rounded-lg p-2 bg-slate-50 flex flex-col">
                <h3 className="text-center font-bold text-slate-700 mb-2">Hasil Peningkatan Ultra HD</h3>
                <div className="aspect-w-1 aspect-h-1 bg-slate-200 rounded-md flex items-center justify-center overflow-hidden flex-grow">
                  {isLoading ? (
                    <div className="flex flex-col items-center">
                      <svg className="animate-spin h-10 w-10 text-sky-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <p className="mt-4 text-slate-500 font-medium">AI sedang bekerja...</p>
                    </div>
                  ) : enhancedImageUrl ? (
                    <img 
                      src={enhancedImageUrl} 
                      alt="Enhanced" 
                      className="w-full h-full object-contain transition-all duration-300"
                      style={{ filter: currentFilterCss }} 
                    />
                  ) : (
                    <div className="text-center text-slate-400 p-4">Hasil gambar akan muncul di sini.</div>
                  )}
                </div>
                {enhancedImageUrl && !isLoading && (
                  <div className="mt-4">
                    <h4 className="text-center text-sm font-semibold text-slate-600 mb-2">Terapkan Filter Warna</h4>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {filters.map((filter) => (
                        <button
                          key={filter.name}
                          onClick={() => setSelectedFilter(filter.name)}
                          className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                            selectedFilter === filter.name
                              ? 'bg-sky-600 text-white shadow'
                              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                          }`}
                        >
                          {filter.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="mt-6 flex justify-center">
              <button 
                onClick={handleDownload}
                disabled={!enhancedImageUrl || isLoading}
                className="bg-sky-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-sky-700 transition-colors duration-300 shadow-md disabled:bg-sky-300 disabled:cursor-not-allowed"
              >
                Unduh Gambar HD
              </button>
            </div>
          </main>
        )}
      </div>
    </div>
  );
};

export default App;