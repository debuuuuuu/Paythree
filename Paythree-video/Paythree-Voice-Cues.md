# Paythree  /  recording guide

Both silent cuts run 2 minutes 29 seconds at 30 fps. Read conversationally and leave a little space as the page turns. The first version includes actual screen captures. The Ink version illustrates the same steps.

## 0:00 – 0:09   The question

My AI can look up a project and design a banner. But if the API asks for money, who gets to say yes?

## 0:09 – 0:19   Two paths

Open Paythree and choose Agent Services. A public lookup is free. For paid work, the buyer reviews the job and signs for it.

## 0:19 – 0:31   Sign in with Freighter

Here’s my signed-in dashboard. The smart account is still pending. Linking it creates a separate jar for agent spending. I choose how much to put in.

## 0:31 – 0:42   Session permissions

In Sessions, choose which tools the agent can use. Set limits for each transaction and each day. You can revoke access, save contacts and check activity.

## 0:42 – 0:53   Policy simulator

Try the homepage simulator. This request for fifty USDC crosses the twenty USDC auto-approval limit. It pauses for a decision. Other rules can block a request entirely.

## 0:53 – 1:05   A real public API call

Let’s look up Stellar Core. I enter stellar slash stellar-core and run the GitHub query. The result includes the project language, stars and forks. This read costs nothing.

## 1:05 – 1:19   The MCP request

I also called Paythree’s MCP server with the public data query tool. The agent supplies GitHub and the repository name. Here are the numbers that came back from that call.

## 1:19 – 1:30   The provider side

Now suppose I want a product banner. This two XLM listing is a sample. A real provider publishes the service, proves domain ownership and checks the HTTPS endpoint.

## 1:30 – 1:42   From draft to escrow

For a verified provider, the agent can draft the job through MCP. The buyer checks dimensions, price and deadline, then signs in Freighter to fund Testnet escrow.

## 1:42 – 1:54   Check the work

The provider calls the listed API and signs a fingerprint of the returned PNG. The buyer judges the design. The verifier checks the file fingerprint and size before signing release.

## 1:54 – 2:06   Release or refund

With buyer approval and verifier sign-off, escrow can pay the provider. If the buyer disputes the job, it stays locked. After expiry, the worker can refund the buyer.

## 2:06 – 2:19   Recovery after payment

What if an API payment went through but its response got lost? In the x402 recovery pilot, a supported provider can return the result against the original proof. If payment is uncertain, stop for review.

## 2:19 – 2:29   Try it yourself

You can try GitHub, Wikipedia or the USGS earthquake feed from Agent Services. Start with a free query. Then decide what you want your agent to be allowed to spend.
