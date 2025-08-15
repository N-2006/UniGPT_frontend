import { getChatSessions } from "@/services/apiService";

export async function redirectToLatestSession(router: { push: (path: string) => void }) {
    const latestSessionId = localStorage.getItem('latestSessionId');
    if (latestSessionId) {
        router.push(`/chat/${latestSessionId}`);
        return;
    }

    const sessions = await getChatSessions();
    if (sessions && sessions.data.length > 0) {
        const latestSessionId = sessions.data[0].id;
        localStorage.setItem('latestSessionId', latestSessionId);
        router.push(`/chat/${latestSessionId}`);
    }
}

// Check token expiration
export const checkTokenExpiration = (setIsTokenExpired: (isTokenExpired: boolean) => void) => {
    const token = localStorage.getItem('authToken');
    if (!token) {
        setIsTokenExpired(true);
        return;
    }

    const tokenData = JSON.parse(atob(token.split('.')[1]));
    const expirationTime = tokenData.exp * 1000; // Convert to milliseconds
    const currentTime = Date.now();

    if (currentTime >= expirationTime) {
        setIsTokenExpired(true);
    }
};

export const handleLogout = (router: { push: (path: string) => void }) => {
    try {
        // Check if the token exists before trying to remove it
        const token = localStorage.getItem('authToken');
        console.log('Current token:', token);

        // Clear all items from localStorage
        localStorage.clear();
        
        // Verify that the token has been removed
        const tokenAfterRemoval = localStorage.getItem('authToken');
        console.log('Token after removal:', tokenAfterRemoval);

        // Redirect to the login page
        router.push('/login');

    } catch (error) {
        console.error('Error during logout:', error);
    }
};
