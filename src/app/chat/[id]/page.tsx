"use client";

// general imports
import React, { useState, useEffect, useRef, ComponentPropsWithoutRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { UUID } from "crypto";
import JSON5 from 'json5';
import { useRouter } from 'next/navigation';

// services imports
import { getChatSessionMessages, sendMessageInChatSession, sendLLMRunFeedback } from '@/services/apiService';
import { verifyToken } from '@/services/apiService';
import { handleLogout } from '@/utils/sessionUtils';

// visual elements import
import { Send, BookOpen, Lightbulb, Menu, Loader2, ThumbsUp, ThumbsDown, X } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogClose,
    DialogDescription
} from "@/components/ui/dialog"
import { Textarea as Textarea2 } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import RightMenu, { RightMenuHandle } from '@/components/ui/RightMenu';

// types import
import { MessageBrief, MessageFeedback, ExerciseOptions } from '@/types/types';

// markdown and formatting imports
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';


export default function ChatPage() {
    const [messages, setMessages] = useState<MessageBrief[]>([]); // messages list
    const [input, setInput] = useState(''); // message input
    const chatScrollAreaRef = useRef<HTMLDivElement>(null); // used to scrool to the bottom when the chat has been initialised and when new message has been generated
    const [isLoadingMessages, setIsLoadingMessages] = useState(true); // loading messages flag
    const [isWaitingForAI, setIsWaitingForAI] = useState(false); // waiting for AI response flag
    const [currentSessionId, setCurrentSessionId] = useState<string | null>(null); // current chat id

    const router = useRouter();

    // set current session id
    useEffect(() => {
        const sessionId = window.location.pathname.split('/').pop();
        if (sessionId) {
            setCurrentSessionId(sessionId);
        }
    }, []);

    // check if the token is valid and if not, logout
    useEffect(() => {
        const checkTokenValidity = async () => {

            const token = localStorage.getItem('authToken');
            if (!token) {
                handleLogout(router);
                return;
            }
    
            try {
                const response = await verifyToken(token);
                if (response.status !== 'valid') {
                    console.log('...Token is invalid');
                    handleLogout(router);
                }
            } catch (error) {
                console.error('Token validation failed:', error);
                handleLogout(router);
            }
        };
    
        checkTokenValidity();
    }, []);


    const scrollToBottom = () => {
        if (chatScrollAreaRef.current) {
            const scrollContainer = chatScrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
            if (scrollContainer) {
                scrollContainer.scrollTop = scrollContainer.scrollHeight;
            } else {
                console.error('Scroll container not found');
            }
        } else {
            console.error('chatScrollAreaRef is not set');
        }
    };


    // right menu related code

    const rightMenuRef = useRef<RightMenuHandle>(null);

    const handleToggleRightMenu = () => {
        rightMenuRef.current?.toggleRightMenu();
    };


    // chat form interactions

    const [showExerciseOptions, setShowExerciseOptions] = useState(false);
    const [options, setOptions] = useState<ExerciseOptions>({});

    const handleSend = async (content: string = input) => {
        if (content.trim()) {
            setIsWaitingForAI(true);
            const newMessage: MessageBrief = {
                id: uuidv4(),
                content: content,
                sender: 'user'
            };
    
            setMessages(prevMessages => {
                const updatedMessages = [...prevMessages, newMessage];
                const sessionId = window.location.pathname.split('/').pop();
                if (sessionId) {
                    localStorage.setItem(`chatMessages-${sessionId}`, JSON.stringify(updatedMessages));
                }
                return updatedMessages;
            });
            setInput('');
            setShowExerciseOptions(false);
    
            setTimeout(() => {
                scrollToBottom();
                handleAIResponse(newMessage);
            }, 0);
        }
    };

    const handleAIResponse = async (userMessage: MessageBrief) => {
        try {
            const sessionId = window.location.pathname.split('/').pop();
            if (!sessionId) {
                console.error('No session ID found');
                return;
            }
    
            const aiResponseStream = await sendMessageInChatSession(sessionId, { content: userMessage.content });
    
            let accumulatedContent = '';
            let fullMessage = ''
            let finalContent = '';
            let finalOptions = {};
            let isEndOfStream = false;
            let aiMessageId = '';
        
            for await (const chunk of aiResponseStream) {
                // console.log('Received chunk:', chunk);

                // Extract message ID from chunk content if it starts with [id]
                const idMatch = chunk.content.match(/^\[(.*?)\]/);
                if (idMatch) {
                    aiMessageId = idMatch[1];
                    // Remove the ID prefix from the content
                    chunk.content = chunk.content.replace(/^\[(.*?)\]/, '');
                }

                // console.log(`Chunk content: ${chunk.content}`);
                
                if (chunk.content.includes('END_OF_STREAM')) {
                    isEndOfStream = true;
                    fullMessage = chunk.content;
                    continue;
                } else if (!isEndOfStream) {
                    accumulatedContent += chunk.content;
                }

                // this is separate from the above as we need the next chunk after the END_OF_STREAM
                if (isEndOfStream) {
                    fullMessage = chunk.content; // Set finalContent to everything accumulated so far
                    console.log(`fullMessage: ${fullMessage}`);


                // // Process the final JSON chunk, if any
                // if (isEndOfStream) {
                    // console.log('JSON chunk after END_OF_STREAM:', fullMessage);
                    console.log(`Type of parsedChunk: ${typeof fullMessage}`);
                    console.log(`Full message: ${fullMessage}`);
                    try {
                        // const jsonString = fullMessage.replace(/^'|'$/g, '');
                        // console.log('Cleaned JSON string:', jsonString);
                        const parsedChunk = JSON5.parse(preprocessJsonString(fullMessage));//jsonString);
                        console.log('Parsed chunk:', parsedChunk);
                        
                        finalOptions = parsedChunk.options || {};

                        finalContent = parsedChunk.content

                        // Update the message with the final content
                        setMessages(prevMessages => {
                            const newMessages = [...prevMessages];
                            const aiMessageIndex = newMessages.findIndex(msg => msg.id === aiMessageId);
                            if (aiMessageIndex !== -1) {
                                newMessages[aiMessageIndex] = {
                                    ...newMessages[aiMessageIndex],
                                    content: finalContent,
                                };
                            }
                            return newMessages;
                        });
                    } catch (parseError) {
                        console.error('Error parsing JSON chunk:', parseError);
                        console.log('Problematic JSON string:', fullMessage);
                    }
                // }
                }

                
                // Update message during streaming
                setMessages(prevMessages => {
                    const newMessages = [...prevMessages];
                    const aiMessageIndex = newMessages.findIndex(msg => msg.id === aiMessageId);
                    if (aiMessageIndex !== -1) {
                        newMessages[aiMessageIndex] = {
                            ...newMessages[aiMessageIndex],
                            content: accumulatedContent,
                            metadata: {
                                ...newMessages[aiMessageIndex].metadata,
                                ...chunk.metadata
                            }
                        };
                    } else {
                        newMessages.push({
                            id: aiMessageId,
                            content: accumulatedContent,
                            sender: 'ai',
                            metadata: chunk.metadata
                        });
                    }
                    localStorage.setItem(`chatMessages-${sessionId}`, JSON.stringify(newMessages)); // Update local storage with the new messages
                    return newMessages;
                });
        
                setTimeout(scrollToBottom, 0);
            }
        
    
            if(finalContent) {
                // Update the message with the final content
                setMessages(prevMessages => {
                    const newMessages = [...prevMessages];
                    const aiMessageIndex = newMessages.findIndex(msg => msg.id === aiMessageId);
                    if (aiMessageIndex !== -1) {
                        newMessages[aiMessageIndex] = {
                            ...newMessages[aiMessageIndex],
                            content: finalContent,
                        };
                    }
                    return newMessages;
                });
            };
            
        
            // Set options and show them
            setOptions(finalOptions);
            setShowExerciseOptions(Object.keys(finalOptions).length > 0);
        
            setIsWaitingForAI(false);
        } catch (error) {
            console.error('Error sending message:', error);
            setIsWaitingForAI(false);
        }
    };


    // ai responses processing

    // for parsing exercise options received from the api 
    const uuidRegex = /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/i;

    // preprocessing the string to be parsed by JSON5
    const preprocessJsonString = (str: string) => {
        // // Replace Python None with JSON null
        str = str.replace(/None/g, 'null');
        // Replace Python False with react JSON false
        str = str.replace(/False/g, 'false');
        // Replace Python True with react JSON true 
        str = str.replace(/True/g, 'true');
        // // Replace single quotes with double quotes for property names and values
        // str = str.replace(/'([^']+)'(?=\s*:)/g, '"$1"'); // Keys
        // str = str.replace(/:\s*'([^']*)'/g, ': "$1"'); // Values

        // // Quote double quotes inside values
        // str = str.replace(/:\s*"(.*?)"/g, (match, p1) => `:"${p1.replace(/"/g, "'")}"`);
        // str = str.replace(/"/g, '');
    
        // // // Ensure all single quotes are replaced with double quotes
        // // str = str.replace(/'/g, "\\'");
        console.log(`preprocessed string: ${str}`);
        return str;
    };
    
    
    // const preprocessContent = (content: string) => {
    //     return content.replace(/\\/g, '\\');
    // };


    // chat form code

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setInput(e.target.value);
        adjustInputHeight(e.target);
    };
    
    const adjustInputHeight = (inputElement: HTMLTextAreaElement) => {
        inputElement.style.height = 'auto'; // Reset height
        inputElement.style.height = `${inputElement.scrollHeight}px`; // Set to scroll height
    };

    const handleExerciseOptionSelect = (id: string, orderNumber: number) => {
        // Send a message with the exercise ID and order number
        const message = `${id} (Option ${orderNumber})`;
        handleSend(message);
        
        // Switch back to the normal input form
        setShowExerciseOptions(false);
        setOptions({});
    };

    const handleNoneOfTheAboveExercises = () => {
        handleSend("None of the above");
        setShowExerciseOptions(false);
        setOptions({});
    };


    // feedback window and functions code

    const [isMessageFeedbackModalOpen, setIsMessageFeedbackModalOpen] = useState(false);
    const [currentMessageFeedback, setCurrentMessageFeedback] = useState<MessageFeedback | null>();

    const openMessageFeedbackModal = (messageId: UUID, isPositive: boolean) => {
        const initialRating = isPositive ? 9 : 3;
        setCurrentMessageFeedback({ messageId, rating: initialRating, comment: '' });
        setIsMessageFeedbackModalOpen(true);
    };

    const handleMessageFeedbackRatingChange = (value: number[]) => {
        setCurrentMessageFeedback(prev => {
            if (!prev) return null;
            return { ...prev, rating: value[0] };
        });
    };

    const handleMessageFeedbackCommentChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        setCurrentMessageFeedback(prev =>
            prev ? { ...prev, comment: event.target.value } : null
        );
    };

    const submitMessageFeedback = async () => {
        if (!currentMessageFeedback) {
            console.error('No feedback to submit');
            return;
        }
    
        const { messageId, rating, comment } = currentMessageFeedback;
    
        try {
            const response = await sendLLMRunFeedback(messageId, rating, comment, currentSessionId);
            console.log('Feedback submitted successfully:', response);
            setIsMessageFeedbackModalOpen(false);
        } catch (error) {
            console.error('Error submitting feedback:', error);
        }
    };


    // loading chat messages
    useEffect(() => {

        const fetchChatMessages = async () => {
            const urlParams = new URLSearchParams(window.location.search);
            const isNewSession = urlParams.get('newSession') === 'true';

            
            if (!isNewSession) {
                    try {
                    setIsLoadingMessages(true);
                    const sessionId = window.location.pathname.split('/').pop();
                    if (sessionId) {
                        const cachedMessages = localStorage.getItem(`chatMessages-${sessionId}`);
                        if (cachedMessages) {
                            setMessages(JSON.parse(cachedMessages));
                        } else {
                            const response = await getChatSessionMessages(sessionId);
                            if (response && Array.isArray(response.messages) && response.messages.length > 0) {
                                setMessages(response.messages);
                                localStorage.setItem(`chatMessages-${sessionId}`, JSON.stringify(response.messages));
                            } else {
                                console.log('No messages found for this session');
                            }
                        }
                    }
                } catch (error) {
                    console.error('Error fetching chat messages:', error);
                } finally {
                    setIsLoadingMessages(false);
                }
            // if it is a new session, no need to fetch messages
            } else {
                setIsLoadingMessages(false);
            }
        };
    
        fetchChatMessages();
    }, []);


    // scrolling to the bottom of the chat once the messages have been loaded
    useEffect(() => {
        if (isLoadingMessages) {
            setTimeout(scrollToBottom, 100); // Increased timeout to ensure DOM update
        }
    }, [isLoadingMessages]);



    return (
        <div className="relative h-screen bg-gray-100 overflow-hidden">
            <Card className="w-full mx-auto bg-white shadow-lg flex flex-col h-full">

                <CardHeader className="bg-white border-b border-gray-200 p-4 flex-shrink-0">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <BookOpen className="text-cyan-700" size={24} />
                            <h1 className="text-xl font-bold text-cyan-700">Sarina</h1>
                        </div>
                        <Button onClick={handleToggleRightMenu} variant="ghost">
                            <Menu size={24} />
                        </Button>
                    </div>
                </CardHeader>

                <CardContent className="flex-grow overflow-hidden p-0">
                    <ScrollArea className="h-full p-4" ref={chatScrollAreaRef}>
                        {isLoadingMessages ? (
                            <div className="text-center text-gray-500">Messages loading...</div>
                        ) : messages.length === 0 ? (
                            <div className="text-center text-gray-500">No messages yet. Start the conversation!</div>
                        ) : (
                            messages
                            .filter(message => !(message.sender === 'user' && uuidRegex.test(message.content)))
                            .map((message) => (
                                <div key={message.id} id={message.id} className={`mb-4 ${message.sender === 'user' ? 'text-right' : ''}`}>
                                    <div
                                    className={`inline-block p-4 rounded-2xl ${
                                        message.sender === 'user'
                                        ? 'bg-sky-50 text-black self-end break-words whitespace-normal max-w-[75%]'
                                        : 'bg-white text-black self-start break-words whitespace-normal max-w-[75%]'
                                    }`}
                                    >
                                        {message.sender === 'ai' && (
                                            <div className="w-8 h-8 bg-cyan-700 rounded-full flex items-center justify-center text-white mb-2">
                                                <Lightbulb size={20} />
                                            </div>
                                        )}
                                        <div className="mb-2">
                                            {message.sender === 'ai' ? (
                                                <ReactMarkdown
                                                    className="prose max-w-none"
                                                    remarkPlugins={[remarkMath]}
                                                    rehypePlugins={[rehypeKatex]}
                                                    components={{
                                                        code({inline, className, children, ...props}: ComponentPropsWithoutRef<'code'> & { inline?: boolean }) {
                                                            const match = /language-(\w+)/.exec(className || '')
                                                            return !inline && match ? (
                                                                <SyntaxHighlighter
                                                                    {...props}
                                                                    style={vscDarkPlus}
                                                                    language={match[1]}
                                                                    PreTag="div"
                                                                >
                                                                    {String(children).replace(/\n$/, '')}
                                                                </SyntaxHighlighter>
                                                            ) : (
                                                                <code {...props} className={className}>
                                                                    {children}
                                                                </code>
                                                            )
                                                        }
                                                    }}
                                                >
                                                    {message.content}
                                                </ReactMarkdown>
                                            ) : (
                                                message.content
                                            )}
                                        </div>
                                        {message.sender === 'ai' && (
                                            <div className="mt-2 flex justify-end space-x-2 pr-2 pb-1">
                                                <button
                                                    onClick={() => openMessageFeedbackModal(message.id.replace('run-', '') as UUID, true)}
                                                    title="Positive feedback"
                                                >
                                                    <ThumbsUp size={16} />
                                                </button>
                                                <button
                                                    onClick={() => openMessageFeedbackModal(message.id.replace('run-', '') as UUID, false)}
                                                    className="text-red-600 hover:text-red-800"
                                                    title="Negative feedback"
                                                >
                                                    <ThumbsDown size={16} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </ScrollArea>
                </CardContent>

                <CardFooter className="p-4 bg-gray-100 flex-shrink-0">
                    {showExerciseOptions ? (
                        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
                        {Object.entries(options).map(([id, optionContent], index) => (
                            <div key={id} className="flex flex-col space-y-2">
                                <div className="flex-grow p-3 bg-white rounded-lg shadow">
                                    <ReactMarkdown
                                        className="prose max-w-none"
                                        remarkPlugins={[remarkMath]}
                                        rehypePlugins={[rehypeKatex]}
                                    >
                                        {optionContent.content}
                                    </ReactMarkdown>
                                </div>
                                <Button 
                                    onClick={() => handleExerciseOptionSelect(id, index + 1)}
                                    className="w-full bg-cyan-700 hover:bg-cyan-700 text-white"
                                >
                                    Select option {index + 1}
                                </Button>
                            </div>
                        ))}
                        <div className="flex flex-col space-y-2">
                            <div className="flex-grow p-3 bg-white rounded-lg shadow">
                                <p>None of the above options are suitable.</p>
                            </div>
                            <Button 
                                onClick={handleNoneOfTheAboveExercises}
                                className="w-full bg-gray-500 hover:bg-gray-600 text-white"
                            >
                                None of the above
                            </Button>
                        </div>
                    </div>
                    ) : (
                        <div className="flex w-full items-center space-x-2">
                            <textarea
                                placeholder="Ask me anything..."
                                value={input}
                                onChange={handleInputChange}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey && !isWaitingForAI && !isLoadingMessages) {
                                        handleSend();
                                        e.preventDefault(); // Prevent default Enter behavior
                                    }
                                }}
                                className={`flex-grow bg-white ${isWaitingForAI || isLoadingMessages ? 'opacity-50' : ''}`}
                                disabled={isWaitingForAI || isLoadingMessages}
                                style={{ resize: 'none', overflow: 'hidden', height: 'auto', borderRadius: '0' }} // Remove border radius
                            />
                            <Button 
                                onClick={() => handleSend()} 
                                className={`rounded-full ${isWaitingForAI || isLoadingMessages ? 'bg-gray-400' : 'bg-cyan-700 hover:bg-cyan-900'}`}
                                disabled={isWaitingForAI || isLoadingMessages}
                            >
                                {isWaitingForAI ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Send size={18} />
                                )}
                            </Button>
                        </div>
                    )}
                </CardFooter>
            </Card>

            {/* Right Menu */}
            <RightMenu
                // chatSessions={chatSessions}
                // onNewSession={handleNewSession}
                ref={rightMenuRef}
                // isLoading={isLoadingSessions}
            />

            {/* Feedback Modal */}
            <Dialog open={isMessageFeedbackModalOpen} onOpenChange={setIsMessageFeedbackModalOpen}>
                <DialogContent className="bg-white dark:bg-gray-800">
                    <DialogHeader>
                        <DialogTitle>Provide Feedback</DialogTitle>
                        <DialogDescription>
                            Please rate your experience and provide any additional comments.
                        </DialogDescription>
                        <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
                            <X className="h-4 w-4" />
                            <span className="sr-only">Close</span>
                        </DialogClose>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <label htmlFor="messageId" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Message ID
                            </label>
                            <div id="messageId" className="text-gray-600">
                                {currentMessageFeedback?.messageId}
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <label htmlFor="rating" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Rating
                            </label>
                            <div className="relative pt-6">
                                <Slider
                                    id="rating"
                                    min={0}
                                    max={10}
                                    step={1}
                                    value={[currentMessageFeedback?.rating ?? 0]}
                                    onValueChange={handleMessageFeedbackRatingChange}
                                    className="w-full"
                                />
                                <span
                                    className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-full 
                                    bg-primary text-primary-foreground rounded-md px-2 py-1 text-sm"
                                    style={{ left: `${((currentMessageFeedback?.rating ?? 0) / 10) * 100}%` }}
                                >
                                    {currentMessageFeedback?.rating ?? 'N/A'}
                                </span>
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <label htmlFor="feedback" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Your Feedback
                            </label>
                            <Textarea2
                                id="feedback"
                                value={currentMessageFeedback?.comment}
                                onChange={handleMessageFeedbackCommentChange}
                                placeholder="Please provide your feedback here..."
                                className="w-full"
                            />
                        </div>
                    </div>
                    <Button type="button" onClick={submitMessageFeedback}>Submit Feedback</Button>
                </DialogContent>
            </Dialog>
        </div>
    );
}