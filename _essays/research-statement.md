---
title: My Research Statement
date: 2026-12-22
permalink: /research-statement/
affiliation: The University of Hong Kong
references: true
description: Zi-Shen Li’s research statement on quantum metrology, quantum learning and computational complexity.
---

## 1 My research to date {#section-1}

I have spent most of my PhD studying quantum metrology, particularly its connections with thermodynamics, non-Markovian dynamics and indefinite causal order. More recently, I have been asking how much computation it takes to learn from a quantum system.

Along the way, I have had the pleasure of working with many wonderful mentors and collaborators, including [Yuxiang Yang](https://yangyx09.github.io/), [Giulio Chiribella](https://www.cs.hku.hk/people/academic-staff/giulio/), [Entong He](https://heentong.github.io/), [Yanglin Hu](https://yanglin97.github.io/), [Xiao-Wei Li](https://arxiv.org/abs/2603.18479), [Xinyue Long](https://spinq.com.cn/), [Dawei Lu](https://www.sustech.edu.cn/en/faculties/ludawei.html), [Bujiao Wu](https://sziqa.ac.cn/en/category/1086/detail/7208), [Xiaodong Yang](https://scholar.google.com/citations?user=ArBdHZQAAAAJ&hl=zh-CN), and [Man-Hong Yung](https://scholar.google.com/citations?user=vjRoj1gAAAAJ&hl=en). I look forward to new collaborations in the years ahead.

### Physical resources for quantum metrology

In my first two years as a PhD student, my collaborators and I asked how knowledge of a probe's environment could improve the precision of a measurement. In one of my first projects&nbsp;[\[1\]](#ref-1), we exploited the memory of the environment to recover nearly optimal precision in frequency estimation even when we could not time our control pulses accurately. In quantum thermometry&nbsp;[\[2\]](#ref-2), we asked which probes make the best thermometers when we have very little time to let them thermalize. In the model we studied, we found that the optimal probes typically also exhibit the quantum Mpemba effect.

I later asked how much precision we could gain by controlling the order in which a probe encounters different processes&nbsp;[\[3\]](#ref-3). We showed that indefinite causal order can offer an unbounded advantage in precision even for finite-dimensional systems.

What I took away from these projects was a common way of thinking about quantum metrology and learning. Whether we want to estimate a temperature or learn an entire quantum process, we have considerable freedom in how we prepare a probe, control its evolution and measure it. Much of my work had gone into understanding how best to use this freedom. I had given far less thought to how much computation it would cost us.

### The computational cost of learning quantum processes

This led to my favorite project so far&nbsp;[\[4\]](#ref-4). Given a fixed number of uses of an unknown process, we asked how much computation is necessary to learn a property of it to a prescribed accuracy.

One distinction I find particularly useful is whether we can spread a computational cost over many uses of the process. For instance, we may prepare an expensive probe just once and let it accumulate a phase over many queries. In contrast, some control operations have to be performed over and over again. We identified conditions under which this repeated cost is unavoidable and derived a trade-off between the number of gates and the number of queries. We also proved lower bounds on the complexity of preparing sensitive probes and of extracting an estimate from measurement outcomes.

## 2 My future research {#section-2}

I sometimes wish I had started thinking about computational costs earlier in my PhD. Each stage of a learning protocol now seems to me to deserve a research program of its own. In the coming years, I want to understand <strong>when the precision limits we have established in quantum learning and metrology can be attained by computationally efficient algorithms.</strong>

One reason I find this question so appealing is that it reopens problems I used to think of as solved. Suppose we know exactly how many queries are necessary and sufficient to learn a quantum process. We may even know the optimal measurement explicitly. If implementing that measurement or interpreting its outcomes takes exponential time, I would still like to know what we can learn with a polynomial amount of computation. I think this question will become increasingly important as we start to design experiments with access to fault-tolerant quantum computers.

I would like to approach these problems from both sides. Most of my recent work has been on <strong>lower bounds</strong>. What I enjoy about proving a lower bound is having to understand what all successful protocols must have in common, even when they look very different from one another. In our work on probe preparation, for example, we had to show that <em>every</em> probe a circuit in a given class could prepare would fall short of a polynomial quantum enhancement. I would like to develop similar techniques for understanding the complexity of quantum measurements and of the computation that follows them.

On the <strong>algorithmic side</strong>, I am particularly interested in what a quantum computer can do for a physicist who wants to learn something about a quantum system. One of the most intriguing lessons of our recent work was that learning can be as hard as breaking codes&nbsp;[\[4\]](#ref-4). In an instantaneous quantum polynomial-time (IQP) experiment, estimating a phase from the outcomes of a statistically optimal measurement can be at least as hard as Learning with Errors. This result alone gives us no quantum speedup. It did, however, leave me wondering how often an apparently simple estimation problem conceals a computational problem for which we <em>do</em> have a good quantum algorithm. I would like to look for such examples and understand which features of the underlying physics make the speedup possible.

Looking back, I see two quite different ways in which advances in AI shaped our recent works. The first influence came from the accelerating pace of progress in the broader research community. Our lower bound on probe preparation grew out of OpenAI's work on Moore's conjecture about the complexity of computing parity in QAC<sup>0</sup>&nbsp;[\[4\]](#ref-4). When we read the proof, we were interested in a rather different question. What could the argument tell us about the correlations a shallow circuit can create among a large number of sensors? Working through that proof together eventually led us to our metrological lower bound. It made me wonder how many other results in circuit complexity have consequences for physics that we have yet to recognize.

The second came from using AI in my own research. In the IQP estimation problem&nbsp;[\[4\]](#ref-4), we noticed a resemblance between the structure of our measurement data and a problem in cryptography. Working interactively with AI helped us explore the connection and eventually establish a rigorous reduction. I found it particularly helpful at the stage when I was still learning enough about the other field to ask the right questions.

I find the pace of these developments both exciting and unsettling. Yet, if anything, they have made me more ambitious about what I want to pursue in the coming years. Having spent much of my PhD studying the fundamental limits of quantum metrology, I have become increasingly eager to go one step further and understand how these limits can be approached in practice. I have always wondered what quantum computers will ultimately be useful for, and I would very much like to be part of the effort to find out. I believe that the intersection of quantum learning, metrology and computational complexity is a particularly promising place to look for answers. With the new tools at our disposal, I feel more confident than ever about taking on this challenge.

## References {#references}

<ol class="references">
<li id="ref-1"><span>[1]</span>Zi-Shen Li, Xinyue Long, Xiaodong Yang, Dawei Lu, and Yuxiang Yang, Recovering optimal precision in quantum sensing with time domain imperfections, <a href="https://doi.org/10.1103/xbrk-357g">Phys. Rev. A <strong>112</strong>, L030401</a> (2025). <a href="https://arxiv.org/abs/2409.04223">arXiv:2409.04223</a></li>
<li id="ref-2"><span>[2]</span>Zi-Shen Li and Yuxiang Yang, Quantum Mpemba effect in non-equilibrium quantum thermometry, npj Quantum Information, accepted (2026). <a href="https://arxiv.org/abs/2604.14740">arXiv:2604.14740</a></li>
<li id="ref-3"><span>[3]</span>Yanglin Hu, Zi-Shen Li, Giulio Chiribella, and Yuxiang Yang, Unbounded separation between definite and indefinite causal order in finite-dimensional quantum metrology (2026). <a href="https://arxiv.org/abs/2610.01462">arXiv:2610.01462</a></li>
<li id="ref-4"><span>[4]</span>Zi-Shen Li, Entong He, and Yuxiang Yang, The computational cost of learning quantum processes (2026). <a href="https://arxiv.org/abs/2612.22786">arXiv:2612.22786</a></li>
</ol>
