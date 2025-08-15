"use client";

import React, { useState, useEffect } from 'react';
import { uploadFiles } from '@/services/apiService';

export default function UploadPage() {
    // const [name, setName] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const [id, setId] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [isSuccess, setIsSuccess] = useState<boolean | null>(null);
    const [uploadProgress, setUploadProgress] = useState<number>(0);

    useEffect(() => {
        const userToken = localStorage.getItem('authToken'); // Assuming 'userToken' is used for authentication
        if (!userToken) {
            window.location.href = '/login'; // Redirect to login page
            return;
        }

        if (typeof window !== 'undefined') {

            const pathParts = window.location.pathname.split('/');
            const courseId = pathParts[pathParts.length - 1];
            if (courseId) {
                setId(courseId);
            }
        }
    }, []);

    const formatHeading = (id: string) => {
        return id
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    // const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    //     setName(e.target.value);
    // };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFiles(Array.from(e.target.files));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        const name = localStorage.getItem('userName');// || '');
        // console.log(`Name: ${localStorage.getItem('userName')}`)
        console.log(`Name: ${name}`)

        e.preventDefault();
        if (!id) {
            console.error('Course ID is not set');
            setMessage('Course ID is not set');
            setIsSuccess(false);
            return;
        }
    
        try {
            const response = await uploadFiles(id, name, files, (progressEvent: ProgressEvent) => {
                const total = progressEvent.total || 1; // Avoid division by zero
                const current = progressEvent.loaded;
                setUploadProgress(Math.round((current / total) * 100));
            });
            console.log('Upload successful:', response);
            setMessage('Upload successful!');
            setIsSuccess(true);
        } catch (error) {
            console.error('Upload failed:', error);
            setMessage('Upload failed. Please try again.');
            setIsSuccess(false);
        }
    };

    return (
        <div className="flex items-center justify-center h-screen bg-gray-100">
            <form onSubmit={handleSubmit} className="bg-white p-8 rounded shadow-md w-96">
                <h1 className="text-xl font-bold mb-4">
                    {id ? `Upload materials of the course ${formatHeading(id)}` : 'Course ID not found'}
                </h1>
                <div className="mb-4">
                    <input
                        type="file"
                        multiple
                        onChange={handleFileChange}
                        className="w-full p-2 border border-gray-300 rounded"
                    />
                </div>
                <button
                    type="submit"
                    className="w-full p-2 bg-teal-400 text-white rounded hover:bg-teal-500"
                >
                    Submit
                </button>
                {uploadProgress > 0 && uploadProgress < 100 && (
                    <div className="mt-4 text-center text-blue-500">
                        Uploading: {uploadProgress}%
                    </div>
                )}
                {message && (
                    <div className={`mt-4 text-center ${isSuccess ? 'text-green-500' : 'text-red-500'}`}>
                        {message}
                    </div>
                )}
            </form>
        </div>
    );
}