const { WebSocketServer, WebSocket } = require('ws');
const database = require('./database.js');

let socketServer;

function peerProxy(httpServer) {
    socketServer = new WebSocketServer({
        server: httpServer,
        path: '/ws',
    });

    socketServer.on('connection', async (socket, req) => {
        socket.on('error', console.error);

        const cookies = req.headers.cookie || '';
        const token = cookies
            .split(';')
            .map((cookie) => cookie.trim())
            .find((cookie) => cookie.startsWith('token='))
            ?.substring(6);

        try {
            const user = token
                ? await database.userCollection.findOne({ token })
                : null;

            if (!user) {
                socket.close(1008, 'Unauthorized');
                return;
            }

            socket.email = user.email;
            socket.token = token;
            socket.isAlive = true;

            console.log(`WebSocket connected: ${socket.email}`);

            socket.on('pong', () => {
                socket.isAlive = true;
            });

            socket.on('close', () => {
                console.log(`WebSocket disconnected: ${socket.email}`);
            });
        } catch (error) {
            console.error('WebSocket authentication failed:', error);
            socket.close(1011);
        }
    });

    setInterval(() => {
        socketServer.clients.forEach((client) => {
            if (client.isAlive === false) {
                return client.terminate();
            }

            client.isAlive = false;
            client.ping();
        });
    }, 10000);
}

module.exports = { peerProxy };