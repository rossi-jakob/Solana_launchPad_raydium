import colors from "colors"
import dotenv from 'dotenv'
import base58 from 'bs58';
import { createAccounts, createOpenBookMarket, createPool, createPoolAndInitialBuy, createToken, getPoolInfo, getTipTransaction, registerAddressLookup, sendBundleConfirmTxId, setFreezeAuthority, setMintAuthority } from "./utils/solana";
import { Keypair, clusterApiUrl, Connection, VersionedTransaction, Transaction, LAMPORTS_PER_SOL, PublicKey, AddressLookupTableAccount } from "@solana/web3.js";
import { pinJSONToIPFS } from "./utils/pinatasdk";
import { writeFileSync } from 'fs'
import { validate } from "node-crypto-validator";

dotenv.config();

const TEST_MODE = process.env.TEST_MODE == 'true'
// SOLANA RPC
const RPC_URL = process.env.SOLANA_RPC_URL ? process.env.SOLANA_RPC_URL : clusterApiUrl("mainnet-beta");
const connection = new Connection(RPC_URL, {
    commitment: "confirmed",
    confirmTransactionInitialTimeout: 60 * 1000,
});

// DEPOSIT WALLET
const DEPOSIT_SECRET = base58.decode(process.env.DEPOSIT_PRIVATE_KEY!);
const DEPOSIT = Keypair.fromSecretKey(DEPOSIT_SECRET);
const DEPOSIT_ADDRESS = DEPOSIT.publicKey;

// MAX RETRY
const MAX_RETRY = 3;
// JITO TIP
const JITO_TIP = parseFloat(process.env.JITO_TIP || '0.001')

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const createWallets = async (tokenMint: string, count: number) => {

    let result = [];
    let wallets = ''
    for (let i = 0; i < count; i++) {
        const keypair = Keypair.generate()
        result.push(keypair)
        wallets += base58.encode(keypair.secretKey) + '\n'
    }
    
    const folderPath = './wallets'
    if (!fs.existsSync(folderPath)) {
        fs.mkdirSync(folderPath, { recursive: true });
        // console.log(`Created folder: ${folderPath}`);
    } else {
        // console.log(`Folder already exists: ${folderPath}`);
    }
    writeFileSync(`${folderPath}/${tokenMint}.txt`, wallets);
    return result;
}

const getSolBalance = async (wallet: PublicKey) => {
    while (1) {
        try {
            return await connection.getBalance(wallet)
        } catch (error) {
            console.log(error)
        }
        await sleep(1000);
    }
}

const getRandom = (min: number, max: number) => {
    return min + Math.random() * (max - min)
}

const main = async () => {

    try {
        console.log("======================= *** Raydium Launch Start *** =============================".green)
        const tokenName = process.env.TOKEN_NAME ? process.env.TOKEN_NAME : 'Test'
        const tokenSymbol = process.env.TOKEN_SYMBOL ? process.env.TOKEN_SYMBOL : 'TEST TOKEN'
        const tokenSupply = parseInt(process.env.TOTAL_SUPPLY || '1000000000')
        const tokenImageUrl = process.env.TOKEN_IMAGE_URL ? process.env.TOKEN_IMAGE_URL : ''
        const description = process.env.TOKEN_DESCRIPTION ? process.env.TOKEN_DESCRIPTION : ''
        const telegram = process.env.TOKEN_TELEGRAM ? process.env.TOKEN_TELEGRAM : ''
        const twitter = process.env.TOKEN_TWITTER ? process.env.TOKEN_TWITTER : ''
        const website = process.env.TOKEN_WEBSITE ? process.env.TOKEN_WEBSITE : ''

        const initialSolLp = process.env.INITIAL_SOL_LP ? Number(process.env.INITIAL_SOL_LP) : 0.05;
        const snipingTokenPercent = process.env.INITIAL_TOKEN_SNIPING_PERCENT ? Number(process.env.INITIAL_TOKEN_SNIPING_PERCENT) : 0.03;
        const snipingTokenAmount = tokenSupply * snipingTokenPercent / 100;
        const snipingSolAmount = initialSolLp * snipingTokenAmount / (tokenSupply - snipingTokenAmount)

        if(!validate(DEPOSIT_SECRET)) {
            console.log('Invalid Secret Key');
            return;
        }
        const solBalance = await getSolBalance(DEPOSIT_ADDRESS) || 0;
        let needSol = Number(initialSolLp) + Number(snipingSolAmount) + 1;
        if (solBalance < needSol * LAMPORTS_PER_SOL) {
            console.log(`Insufficient Sol Balance, ${needSol} needed`.red)
            return
        }

        // -- PINNING METADATA --
        let tokenUri = '';
        try {
            const tokenMetaData = {
                name: tokenName,
                symbol: tokenSymbol,
                showName: true,
                createdOn: "https://raydium.io/",
                image: tokenImageUrl,
                description: description,
                twitter: twitter,
                telegram: telegram,
                website: website,
            };

            tokenUri = await pinJSONToIPFS(tokenMetaData);
            if (!tokenUri || tokenUri.length == 0) {
                console.log("Token metadata upload failed".red);
                return;
            } else {
                console.log("Token metadata uploaded".green, tokenUri.yellow);
            }
        } catch (error) {
            console.error(colors.red("Token Meatdata Upload Failed"), error);
            return
        }
        // -- END PINNING METADATA --

        // -- MINTING TOKEN --
        const tokenAccount = Keypair.generate();
        console.log('Minting Token:', tokenAccount.publicKey.toBase58().yellow)
        let retry = 0;
        while (1) {
            try {
                const { mint, transaction } = await createToken(
                    tokenAccount,
                    connection,
                    DEPOSIT_ADDRESS,
                    tokenName,
                    tokenSymbol,
                    tokenUri,
                    9,
                    tokenSupply,
                    false
                );

                if (transaction) {
                    const txns: VersionedTransaction[] = [transaction];

                    try {
                        const revoke_transaction = await setMintAuthority(
                            connection,
                            mint,
                            DEPOSIT_ADDRESS,
                            null
                        );
                        if (revoke_transaction) txns.push(revoke_transaction);
                    } catch (err) {
                        console.log(colors.yellow("Failed to set mint authority:"), err);
                    }

                    try {
                        const freeze_transaction = await setFreezeAuthority(
                            connection,
                            mint,
                            DEPOSIT_ADDRESS,
                            null
                        );
                        if (freeze_transaction) txns.push(freeze_transaction);
                    } catch (err) {
                        console.log(colors.yellow("Failed to set freeze authority:"), err);
                    }

                    const tipTxn = await getTipTransaction(
                        connection,
                        DEPOSIT_ADDRESS,
                        JITO_TIP
                    );
                    if (tipTxn)
                        txns.push(tipTxn);

                    for (let i = 0; i < txns.length; i++) {
                        const tx = txns[i]
                        tx.sign([DEPOSIT]);
                    }

                    if (TEST_MODE) {
                        for (let i = 0; i < txns.length; i++) {
                            const tx = txns[i]
                            const txId = await connection.sendTransaction(tx)
                            console.log(await connection.confirmTransaction(txId));
                        }
                        break
                    } else {
                        //@ts-ignore
                        const txHash = base58.encode(txns[0].signatures[0]);
                        console.log('Token create txHash', txHash)
                        const result = await sendBundleConfirmTxId(
                            [txns],
                            [txHash],
                            connection
                        );

                        if (result) {
                            console.log(colors.green("Minting Token Success"));
                        }
                    }

                }
            } catch (error) {
                console.error(colors.red('Create Token Error:'), error);
            }

            retry++;
            if (retry > MAX_RETRY) return
            console.log(colors.yellow(`Retrying... (${retry}/${MAX_RETRY})`));
            await sleep(1000 * 2 ** retry);
        }
        console.log('Minting Token Success'.green)
        const tokenMint = tokenAccount.publicKey.toBase58();
        // -- END MINTING TOKEN --

        // -- OPENBOOK MARKET ID --
        retry = 0
        console.log("Checking Market ID...".yellow);
        while (1) {
            try {
                const { transactions } = await createOpenBookMarket(
                    connection,
                    tokenMint,
                    "So11111111111111111111111111111111111111112",
                    1,
                    0.0001,
                    DEPOSIT_ADDRESS
                );

                if (transactions) {
                    let verTxns = [];
                    for (let tx of transactions) {
                        if (tx instanceof VersionedTransaction) {
                            tx.sign([DEPOSIT])
                            verTxns.push(tx);
                        }
                    }

                    const tipTxn = await getTipTransaction(
                        connection,
                        DEPOSIT_ADDRESS,
                        JITO_TIP,
                    );

                    if (tipTxn) {
                        tipTxn.sign([DEPOSIT])
                        verTxns.push(tipTxn);
                    }
                    if (TEST_MODE) {
                        for (let i = 0; i < verTxns.length; i++) {
                            const txId = await connection.sendTransaction(verTxns[i]);
                            console.log(await connection.confirmTransaction(txId))
                        }
                        break
                    } else {
                        // @ts-ignore
                        const txHash = base58.encode(verTxns[0].signatures[0]);
                        console.log("Openbook market id txHash:", txHash);
                        const result = await sendBundleConfirmTxId(
                            [verTxns],
                            [txHash],
                            connection
                        );
                        if (result) {
                            break;
                        }
                    }
                } else {
                    break;
                }
            } catch (error) {
                console.log('Failed to create Openbook Market ID'.red, error)
            }
            retry++;
            if (retry >= MAX_RETRY) {
                console.log("Failed to create Openbook Market ID".red);
                return;
            }
            await sleep(1000 * 2 ** retry)
        }
        console.log('Openbook Market ID Created Successfully.'.green)
        // -- END OPENBOOK MARKET ID --

        // -- SNIPING WALLET GENERATE --
        const wallets = await createWallets(tokenMint, 32);
        // -- END SNIPING WALLET GENERATE --

        // -- RAYDIUM LAUNCH --
        try {
            if (wallets.length == 0) {
                console.log(`No Sning Wallet Found`.red)
                return;
            }

            // Already created openbook market id
            let poolInfo = await getPoolInfo(connection, tokenMint);
            if (!poolInfo)
                return false;

            const solAmounts: number[] = [];
            let totalWeight = 0;
            for (let i = 0; i < 32; i++) {
                const weight = getRandom(0, 1);
                totalWeight += weight;
                solAmounts.push(weight);
            }

            for (let i = 0; i < 32; i++) {
                solAmounts[i] *= (Number(snipingSolAmount) / totalWeight);
            }

            // -- LOOKUP TABLE REGISTER --
            retry = 0
            console.log("Register Address Lookup...".blue);
            let lookupTableAccounts: AddressLookupTableAccount[] = []

            while (1) {
                try {
                    lookupTableAccounts = await registerAddressLookup(
                        connection,
                        poolInfo,
                        wallets,
                        DEPOSIT
                    );
                    if (lookupTableAccounts.length == 0) {
                        console.log("Failed to register address on lookup table.".red);
                        return;
                    }

                    // console.log("create child accounts...".blue)
                    const result = await createAccounts(
                        connection,
                        lookupTableAccounts,
                        wallets,
                        tokenMint,
                        solAmounts,
                        DEPOSIT
                    );
                    if (result) {
                        break;
                    }
                } catch (error) {
                    console.log("Failed to register address on lookup table.", error);
                }

                retry++;
                if (retry >= MAX_RETRY) {
                    console.log("Failed to register address on lookup table.");
                    return;
                }
                await sleep(1000 * 2 ** retry)
            }
            // -- END LOOKUP TABLE REGISTER --

            // -- CREATE POOL AND INITIAL BUY --
            retry = 0
            console.log("Create Pool and Initial buy to 32 wallets...".blue);
            while (1) {
                try {
                    const transactions = await createPool(
                        connection,
                        tokenMint,
                        Number(tokenSupply),
                        "So11111111111111111111111111111111111111112",
                        Number(initialSolLp),
                        // @ts-ignore
                        poolInfo.marketId,
                        DEPOSIT_ADDRESS
                    );

                    for (let i = 0; i < transactions.length; i++) {
                        // @ts-ignore
                        transactions[i].sign([DEPOSIT])
                    }

                    const result = await createPoolAndInitialBuy(
                        connection,
                        poolInfo,
                        tokenMint,
                        wallets,
                        solAmounts,
                        transactions,
                        lookupTableAccounts
                    );

                    if (result) {
                        break;
                    }
                } catch (error) {
                    console.log("Failed to create pool and initial buy.", error);
                }

                retry++;
                if (retry >= MAX_RETRY) {
                    console.log("Failed to create pool and initial buy.");
                    return false;
                }
                await sleep(1000 * 2 ** retry)
            }
            // -- END CREATE POOL AND INITIAL BUY --

            console.log("Raydium Launch Success!");
            return true;

        } catch (error) {
            console.log('Raydium Launch Failed', error)
        }
        // -- END RAYDIUM LAUNCH --

        console.log("======================= *** Raydium Launch End *** =============================".green)
    } catch (error) {
        console.log('Main', error)
    }
}

main();