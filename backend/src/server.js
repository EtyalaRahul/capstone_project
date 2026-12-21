require('./config/env')
const app = require('./app')
const connectDB = require('./config/db')
const env = require('./config/env')
const { ensureDefaultAdmin } = require('./services/adminBootstrapService')

const startListening = (initialPort) => {
    const tryListen = (port) => {
        const server = app.listen(port, () => {
            console.log(`Server running on port ${port}`)
        })

        server.on('error', (error) => {
            if (error.code === 'EADDRINUSE') {
                const nextPort = Number(port) + 1
                console.warn(`Port ${port} is in use, retrying on port ${nextPort}`)
                tryListen(nextPort)
                return
            }

            console.error(`Server failed to start: ${error.message}`)
            process.exit(1)
        })
    }

    tryListen(initialPort)
}

const startServer = async () => {
    try {
        await connectDB()
        await ensureDefaultAdmin()
        startListening(env.port)
    } catch (error) {
        console.error('Server startup failed')
        process.exit(1)
    }
}

startServer()