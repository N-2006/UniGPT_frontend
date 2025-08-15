"use client";

/**
* This file is used to redirect the user to the latest chat session
*/

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { redirectToLatestSession } from '@/utils/sessionUtils';

const ChatRedirect = () => {
    const router = useRouter();

    useEffect(() => {
        redirectToLatestSession(router);
    }, [router]);

    return null;
};

export default ChatRedirect;
