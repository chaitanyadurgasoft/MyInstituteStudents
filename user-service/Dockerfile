FROM node:18-alpine

RUN apk add --no-cache python3 make g++
RUN apk add --no-cache curl
WORKDIR /app
RUN apk add --no-cache curl
COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 3001

CMD ["npm", "start"]
