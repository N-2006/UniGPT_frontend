import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { transformSnakeToCamel } from '@/utils/typeUtils';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/`,
  headers: {
    'Content-Type': 'application/json',
  },
});


export const login = async (email, password) => {
  try {
    const params = new URLSearchParams();
    params.append('email', email);
    params.append('password', password);

    const response = await api.post('v1/auth/login', params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    const data = transformSnakeToCamel(response.data);

    return data;
  } catch (error) {
    if (error.response) {
      // Log the error response from the server
      console.error('Error response:', error.response.data);
      throw new Error(error.response.data.message || 'Login failed');
    } else {
      throw new Error('An error occurred during login');
    }
  }
};

export const register = async (userData) => {
  const response = await api.post('v1/auth/register', userData);
  const data = transformSnakeToCamel(response.data);
  return data;
};

export const verifyToken = async (token) => {
  const response = await api.post('v1/auth/verify', {}, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};


// Chat Endpoints

export const createChatSession = async () => {
  const token = localStorage.getItem('authToken');
  try {
    const response = await api.post('v1/chat/sessions/', {}, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    // 201 status is success for resource creation
    if (response.status === 201) {
      return response.data;
    }
    
    // If we get here, it's an unexpected status
    throw new Error(`Unexpected response status: ${response.status}`);
  } catch (error) {
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      throw new Error(`HTTP error! status: ${error.response.status}`);
    } else if (error.request) {
      // The request was made but no response was received
      throw new Error('No response received from server');
    } else {
      // Something happened in setting up the request that triggered an Error
      throw new Error('Error setting up the request');
    }
  }
};



export const getChatSessions = async () => {
  const token = localStorage.getItem('authToken');

  if (!token) {
    throw new Error('No authentication token found');
  }

  try {
    const response = await api.get('v1/chat/sessions/', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data;
  } catch (error) {
    
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error('[MONITOR] Error response:', error.response.data);
      console.error('[MONITOR] Error status:', error.response.status);
      console.error('[MONITOR] Error headers:', error.response.headers);
    } else if (error.request) {
      // The request was made but no response was received
      console.error('[MONITOR] Error request:', error.request);
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error('[MONITOR] Error message:', error.message);
    }
    
    throw error;
  }
};



export const getChatSession = async (sessionId) => {
  const response = await api.get(`v1/chat/sessions/${sessionId}`);
  return response.data;
};


export const getChatSessionMessages = async (sessionId) => {//, page = 1, limit = 20
  
  const token = localStorage.getItem('authToken');

  if (!token) {
    throw new Error('No authentication token found');
  }

  try {
    const response = await api.get(`v1/chat/sessions/${sessionId}/messages/?sessionId=${sessionId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data;
  } catch (error) {
    console.error('[MONITOR] Error in getChatSessions:', error);
    
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error('[MONITOR] Error response:', error.response.data);
      console.error('[MONITOR] Error status:', error.response.status);
      console.error('[MONITOR] Error headers:', error.response.headers);
    } else if (error.request) {
      // The request was made but no response was received
      console.error('[MONITOR] Error request:', error.request);
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error('[MONITOR] Error message:', error.message);
    }
    
    throw error;
  }

};


export const sendMessageInChatSession = async (sessionId, content) => {
  const token = localStorage.getItem('authToken');
  const response = await fetch(`${API_BASE_URL}/api/v1/chat/sessions/${sessionId}/messages/`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ content: content.content, sessionId: sessionId })
  });

  if (!response.ok) {
    throw new Error('Network response was not ok');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let accumulatedContent = '';
  let metadata = null;

  return {
    async *[Symbol.asyncIterator]() {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const content = line.slice(6);
            accumulatedContent += content;
            yield {
              id: uuidv4(),
              content: content,
              timestamp: new Date(),
              sender: 'ai',
              metadata: metadata
            };
          } else if (line.startsWith('metadata: ')) {
            metadata = JSON.parse(line.slice(9));
          }
        }
      }
    },
    getFullResponse() {
      return {
        id: uuidv4(),
        content: accumulatedContent,
        timestamp: new Date(),
        sender: 'ai',
        metadata: metadata
      };
    }
  };
};


export const uploadFiles = async (courseId, uploadedBy, files, onUploadProgress) => {
  const token = localStorage.getItem('authToken');
  const formData = new FormData();

  formData.append('course_id', courseId);
  formData.append('uploaded_by', uploadedBy);
  files.forEach(file => formData.append('files', file));

  try {
    const response = await api.post('v1/upload/upload/', formData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress, // Add the progress callback here
    });  

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`HTTP error! status: ${error.response.status}`);
    } else if (error.request) {
      throw new Error('No response received from server');
    } else {
      throw new Error('Error setting up the request');
    }
  }
};


export const sendLLMRunFeedback = async (runId, score, comment, chatId) => {
  const token = localStorage.getItem('authToken');

  const payload = {
    run_id: runId,
    score: score,
    comment: comment,
    chat_id: chatId
  };

  try {
    const response = await api.post('v1/llmops/run_feedback/', payload, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.status === 200) {
      return response.data;
    } else {
      throw new Error(`Unexpected response status: ${response.status}`);
    }
  } catch (error) {
    if (error.response) {
      console.error('Error response:', error.response.data);
      throw new Error(error.response.data.message || 'Feedback submission failed');
    } else {
      throw new Error('An error occurred during feedback submission');
    }
  }
};
