1. To install node modules to run this command.

    `npm install`

    Please install node > 18.1.0

2. Set the environment variables to .env file.
    
    `TEST_MODE` : false

    `DEPOSIT_PRIVATE_KEY` :  DEPOSIT WALLET PRIVATE KEY

    `PINATA_JWT` : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiJjOGE1NDE2NS1hNzdiLTQ2MWItODU1OC0wM2I5NTNhNTU0MTEiLCJlbWFpbCI6ImZpbGlwZ2FqYTIwMkBnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwicGluX3BvbGljeSI6eyJyZWdpb25zIjpbeyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJGUkExIn0seyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJOWUMxIn1dLCJ2ZXJzaW9uIjoxfSwibWZhX2VuYWJsZWQiOmZhbHNlLCJzdGF0dXMiOiJBQ1RJVkUifSwiYXV0aGVudGljYXRpb25UeXBlIjoic2NvcGVkS2V5Iiwic2NvcGVkS2V5S2V5IjoiYWYyNjgyN2Q0NmI1MWJkOGNjYTIiLCJzY29wZWRLZXlTZWNyZXQiOiJkMWRjYTdiOGUwM2ExMmU2YmFiZDdjNTZhZjAyZjQxNzc0ODc0ZDg0ZjQ3NWI1MGRkMGQ4NTMzYTA5ODY4NzI5IiwiZXhwIjoxNzYwMzg3MzA5fQ.9VDSnrRN-ibruiaObK-atplwbQkB5wzjVe9x-bbJcjs'

    `SOLANA_RPC_URL` = Solana RPC URL

    `SNIPE_WALLETS_COUNT` : SNIPING WALLET COUNT. This is 32

    `TOKEN_NAME` : TOKEN NAME. For example, 'Tenkai Token'
    `TOKEN_SYMBOL` : TOKEN SYMBOL. For example, TENKAI 
    `TOKEN_SUPPLY` : TOKEN TOTAL SUPPLY. This is 1000000000
    `TOKEN_IMAGE_URL` = TOKEN IMAGE URL. For example, https://ipfs.io/ipfs/QmYRSH9qiiBmFvMuBE1bfxuQuLhNYyADoW7ba4HucLn57p
    `TOKEN_DESCRIPTION` : TOKEN DESCRIPTION. For example, 'Tenkai Token'
    `TOKEN_TELEGRAM` : TOKEN TELEGRAM URL. For example, https://t.me/justice4ryder
    `TOKEN_TWITTER` : TOKEN TWITTER URL. For example, https://x.com/RyderrCTO 
    `TOKEN_WEBSITE` : TOKEN WEBSITE URL. For example, https://www.speciesunite.com/ny-horse-carriage-petition 

    `INITIAL_SOL_LP` : INITIAL SOL AMOUNT FOR LP. For example, 1
    `INITIAL_TOKEN_SNIPING_PERCENT` : FISRT BUY PERCENT. For example, 20

    `JITO_TIP` : JITO TIP. For example, 0.01

3.To launch your token
    `npm run start`