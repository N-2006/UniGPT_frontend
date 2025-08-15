"use client"

// general imports
import React, { forwardRef, useImperativeHandle, useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

// visual elements imports
import { Button } from '@/components/ui/button';
import { X, MessageSquare, LogOut, PlusCircle } from 'lucide-react';

// types imports
import { ChatSession } from '@/types/types';

// services imports
import { getChatSessions } from '@/services/apiService'; // Add this import
import { createChatSession } from '@/services/apiService';
import { handleLogout, checkTokenExpiration } from '@/utils/sessionUtils';

// This interface defines the handle for the RightMenu component
export interface RightMenuHandle {
    toggleRightMenu: () => void; // Function to toggle the right menu
}


const RightMenu = forwardRef<RightMenuHandle>((_, ref) => {
    const [isRightMenuOpen, setisRightMenuOpen] = useState(false);
    const [localChatSessions, setLocalChatSessions] = useState<ChatSession[]>([]);
    const [isLoadingSessions, setIsLoadingSessions] = useState(true); // loading sessions flag
    const menuRef = useRef<HTMLDivElement>(null);
    const router = useRouter();

    // fetch chat sessions from local storage or server
    useEffect(() => {
        const fetchChatSessions = async () => {
            try {
                setIsLoadingSessions(true);
                const cachedSessions = localStorage.getItem('chatSessions');
                if (cachedSessions) {
                    setLocalChatSessions(JSON.parse(cachedSessions));
                } else {
                    const response = await getChatSessions();
                    setLocalChatSessions(response.data);
                    localStorage.setItem('chatSessions', JSON.stringify(response.data));
                }
            } catch (error) {
                console.error('Error fetching chat sessions:', error);
            } finally {
                setIsLoadingSessions(false);
            }
        };

        fetchChatSessions();
    }, []);

    const toggleRightMenu = () => {
        setisRightMenuOpen(!isRightMenuOpen);
    };

    useImperativeHandle(ref, () => ({
        toggleRightMenu
    }));

    const handleNewSession = async () => {
        try {
            const newSession = await createChatSession();
            const updatedSessions = [newSession, ...localChatSessions];
            setLocalChatSessions(updatedSessions);
            localStorage.setItem('chatSessions', JSON.stringify(updatedSessions));
            try {
                localStorage.setItem('latestSessionId', newSession.id);
            } catch (error) {
                console.error('Error setting latestSessionId:', error);
            }
            setisRightMenuOpen(false);
            router.push(`/chat/${newSession.id}?newSession=true`);
        } catch (error) {
            console.error('Error creating new session:', error);
        }
    };


    // check token expiration regularly
    useEffect(() => {
        const tokenCheckInterval = setInterval(checkTokenExpiration, 60000); // Check every minute

        return () => clearInterval(tokenCheckInterval);
    }, []);


    // handle click outside of the menu when it is open
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node) && isRightMenuOpen) {
                setisRightMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isRightMenuOpen]);


    return (
        <div className={`right-menu ${isRightMenuOpen ? 'open' : 'closed'}`}>
            <div 
                ref={menuRef}
                className={`fixed top-0 right-0 h-full w-64 bg-white shadow-lg transition-transform duration-300 ease-in-out ${isRightMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}
            >
                <div className="p-4">
                    <Button onClick={toggleRightMenu} variant="ghost" className="mb-4">
                        <X size={24} />
                    </Button>

                    <h2 className="text-xl font-bold mb-4">Menu</h2>
                    <ul className="mb-6">
                        <li className="mb-2">
                            <button
                                onClick={() => handleLogout(router)}
                                className="w-full text-left p-2 rounded hover:bg-gray-100 flex items-center"
                            >
                                <LogOut size={18} className="mr-2 text-purple-600" />
                                <span>Logout</span>
                            </button>
                        </li>
                    </ul>

                    <h2 className="text-xl font-bold mb-4">Chat sessions</h2>
                    <button
                        onClick={handleNewSession}
                        className="w-full text-left p-2 rounded hover:bg-gray-100 flex items-center"
                    >
                        <PlusCircle size={18} className="mr-2 text-purple-600" />
                        <span>New Session</span>
                    </button>
                    <div className="p-4">
                        {isLoadingSessions ? (
                            <p>Loading chat sessions...</p>
                        ) : localChatSessions.length > 0 ? (
                            <ul>
                                {localChatSessions.map((session) => (
                                    <li key={session.id} className="mb-2">
                                        <Link href={`/chat/${session.id}`} className="flex items-center text-blue-600 hover:underline">
                                            <MessageSquare size={18} className="mr-2 text-purple-600" />{session.title || `Session ${session.id.substring(0, 5)}`}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p>No chat sessions found.</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
});

RightMenu.displayName = 'RightMenu';

export default RightMenu;
