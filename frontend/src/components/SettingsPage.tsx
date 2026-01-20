import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Upload, Database, RefreshCw, AlertCircle, CheckCircle, Settings as SettingsIcon } from 'lucide-react';
import { exportCSV, importCSV } from '../api';

export const SettingsPage: React.FC = () => {
    const { t } = useTranslation();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: '' });
    const [isLoading, setIsLoading] = useState(false);

    const handleExport = () => {
        exportCSV();
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsLoading(true);
        setImportStatus({ type: null, message: '' });

        try {
            const result = await importCSV(file);
            setImportStatus({
                type: 'success',
                message: t('settings.importSuccess', { imported: result.imported, updated: result.updated })
            });
        } catch (error: any) {
            console.error(error);
            setImportStatus({
                type: 'error',
                message: t('settings.importError')
            });
        } finally {
            setIsLoading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center space-x-3 mb-8">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-3 rounded-xl shadow-lg">
                    <SettingsIcon className="text-white" size={24} />
                </div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    {t('settings.title', 'Settings')}
                </h1>
            </div>

            {/* Data Management Header */}
            <div className="flex items-center space-x-3">
                <div className="bg-gradient-to-br from-gray-500 to-gray-600 p-2 rounded-xl shadow-lg">
                    <Database className="text-white" size={20} />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                    {t('settings.dataManagement', 'Data Management')}
                </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Export Section */}
                <div className="bg-white dark:bg-anime-gray rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 transition-all hover:shadow-md">
                    <div className="flex items-center mb-4">
                        <div className="bg-blue-50 dark:bg-blue-900/30 p-2 rounded-lg mr-3">
                            <Download className="text-blue-600 dark:text-blue-400" size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white">{t('settings.exportData')}</h3>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm">
                        {t('settings.exportDescription')}
                    </p>
                    <button
                        onClick={handleExport}
                        className="w-full flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                    >
                        <Download size={18} />
                        <span>{t('settings.downloadCSV')}</span>
                    </button>
                </div>

                {/* Import Section */}
                <div className="bg-white dark:bg-anime-gray rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 transition-all hover:shadow-md">
                    <div className="flex items-center mb-4">
                        <div className="bg-green-50 dark:bg-green-900/30 p-2 rounded-lg mr-3">
                            <Upload className="text-green-600 dark:text-green-400" size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white">{t('settings.importData')}</h3>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm">
                        {t('settings.importDescription')}
                    </p>

                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept=".csv"
                        className="hidden"
                    />

                    <button
                        onClick={handleImportClick}
                        disabled={isLoading}
                        className={`w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-colors border-2 border-dashed ${isLoading
                            ? 'bg-anime-cream dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-400 cursor-not-allowed'
                            : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/40 hover:border-green-300'
                            }`}
                    >
                        {isLoading ? (
                            <RefreshCw size={18} className="animate-spin" />
                        ) : (
                            <Upload size={18} />
                        )}
                        <span>{isLoading ? t('settings.importing') : t('settings.uploadCSV')}</span>
                    </button>

                    {importStatus.message && (
                        <div className={`mt-4 p-3 rounded-lg flex items-start space-x-2 text-sm ${importStatus.type === 'success' ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400' : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                            }`}>
                            {importStatus.type === 'success' ? <CheckCircle size={16} className="mt-0.5" /> : <AlertCircle size={16} className="mt-0.5" />}
                            <span>{importStatus.message}</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
