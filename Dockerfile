# Use an official Node runtime as the base image
FROM node:18-alpine

# Set the working directory in the container
WORKDIR /src

# Copy package.json and package-lock.json
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Copy the rest of the application code
COPY . .

# Build the Next.js application
RUN npm run build

# Expose the port the app runs on
EXPOSE 3000

# # Install runtime dependencies
# RUN npm install --production

# # Use a startup script to inject environment variables
# COPY docker-entrypoint.sh /usr/local/bin/
# RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# # Start the application using the entrypoint script
# ENTRYPOINT ["docker-entrypoint.sh"]

# Start the application
CMD ["npm", "start"]