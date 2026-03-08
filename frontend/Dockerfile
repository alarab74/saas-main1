FROM node:20-slim

WORKDIR /app

# Copy package files and install dependencies
COPY package.json yarn.lock* ./
RUN yarn install

# Copy frontend code
COPY . .

# Expose the frontend port
EXPOSE 3000

# Start the development server
CMD ["yarn", "start"]
