import axios from "axios";

export const pinJSONToIPFS = async (jsonObj: any) => {
    const PINATA_JWT = process.env.PINATA_JWT;

    let ipfsCid = "";
    try {
        let res = await axios.post(
            "https://api.pinata.cloud/pinning/pinJSONToIPFS",
            { ...jsonObj },
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${PINATA_JWT}`,
                },
            }
        );
        ipfsCid = res.data.IpfsHash;
    } catch (error) {
        console.log('pinJSONToIPFS', error)
    }
    return "https://ipfs.io/ipfs/" + ipfsCid;
};
