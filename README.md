# Running this code locally

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.


# Application Structure Overview

## `@src/app/`
- **Purpose**: Contains the pages of the application.

### `@src/app/chat/[id]/page.tsx`
- **Purpose**: Manages the chat interface for a specific chat session identified by an ID in the URL.

### `@src/app/chat/page.tsx`
- **Purpose**: Redirects the user to their latest chat session.

### `@src/app/upload/[id]/page.tsx`
- **Purpose**: Manages the file upload functionality for a specific course identified by an ID in the URL.

### `@src/app/login/page.tsx`
- **Purpose**: Handles user login functionality.

### `@src/app/register/page.tsx`
- **Purpose**: Manages user registration functionality.

### `@src/app/page.tsx`
- **Purpose**: This file handles the root URL of the application. It checks if a user is logged in by verifying a token stored in local storage. If the user is authenticated, they are redirected to their latest chat session. If not, they are redirected to the login page.

### `@src/app/layout.tsx`
- **Purpose**: Defines the root layout for the application, including global styles and metadata.
- **Key Functions**:
  - Imports and applies custom fonts.
  - Sets up metadata for the application, such as title and description.
  - Wraps the application content with HTML and body tags, applying global styles.

## `@src/components/ui/`
- **Purpose**: Contains reusable UI components.

## `@src/lib/`
- **Purpose**: Contains library-like utilities or helper functions that are used across the application.

## `@src/services/`
- **Purpose**: Contains API service functions that are used to interact with the backend API.

## `@src/types/`
- **Purpose**: Contains type definitions for the application's data structures.

## `@src/utils/`
- **Purpose**: Contains utility functions that are more specific to the application's logic.
