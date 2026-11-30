---
title: Face check-in under a second, without paying for every frame
description: How Meeeetup Coworking's touchless reception works — a free MediaPipe gate in the browser in front of a paid AWS Rekognition match — and why the order of the two is the whole design.
pubDate: 2026-11-30
draft: false
tags: ["computer vision", "aws", "mediapipe", "architecture"]
---

Meeeetup Coworking is a reception and access-control product for coworking spaces in Japan. Its headline feature is a touchless kiosk: you walk up to the door, look at the screen, and you're checked in.

From the front, check-in takes under a second. Behind that is a small decision that shaped the whole feature: **which part of the pipeline is allowed to cost money, and when.**

## The naive version

The obvious build is a camera loop that sends frames to a face-matching API and waits for a hit. It works in a demo. At a real door it has two problems.

- **Most frames are useless.** Someone is mid-stride, turned sideways, half out of frame, or there's nobody there at all. A matcher still has to look at every one of them.
- **Every look is billed.** A cloud matcher like AWS Rekognition charges per call. A loop that streams frames to it pays for the empty hallway.

Latency suffers too: each useless frame is a network round trip the person at the door sits through.

## Two layers, cheapest first

So the pipeline has two layers, and the order is the point.

1. **In the browser: MediaPipe as a quality gate.** Face detection runs on the device, in the kiosk's browser. Its only job is to say "there is a usable face in frame right now." It's free, it's instant, and nothing leaves the device until it says yes.
2. **On the server: AWS Rekognition as the matcher.** Only a frame that passed the gate is sent up, and it's matched against a face collection indexed in S3 to identify the member for check-in or check-out.

```text
camera ──► MediaPipe (in browser)
             │  no usable face → keep looking, nothing sent
             ▼  usable face
           one frame ──► API ──► Rekognition (S3-indexed collection)
                                   │
                                   ▼
                             member → check in / out
```

The gate turns "match every frame" into "match the frames worth matching." The paid call only happens when the cheap check says it's worth it. That's where the cost saving comes from, and because the gate answers instantly, the person at the door gets feedback before the server has said anything.

## Why the gate lives in the browser

Putting detection on the server would have kept the kiosk simpler, but it would have kept the cost too: every frame still crosses the network. Running MediaPipe client-side means:

- **No upload for empty frames.** Bandwidth and server work scale with real arrivals, not with time.
- **Instant feedback.** The gate's answer is local, which makes check-in feel faster than the round trip actually is.
- **Only the frame that's needed leaves the device.** Everything the gate rejects stays on the kiosk.

## One engine underneath

The kiosk isn't a separate system. Meeeetup Coworking runs on the same engine as the Meeeetup events platform, and a space booking is an event under the hood. So the registration, payment and check-in machinery behind the kiosk is the events product's own, reused rather than rebuilt. Almost all of the new work went into the two genuinely new parts: the reservation rules and the facial reception itself.

## What I took away

Think in cost and latency layers. Put the cheap, local check first and let it decide whether the expensive, remote one runs. The same shape shows up well beyond computer vision: validate on the client before you call the API, filter before you query, cache before you compute. The face kiosk just made the bill for getting it wrong very easy to see.
