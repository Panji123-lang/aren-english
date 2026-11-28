import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_inappwebview/flutter_inappwebview.dart';
import 'package:permission_handler/permission_handler.dart';

final InAppLocalhostServer _localhostServer = InAppLocalhostServer(
  documentRoot: 'assets/web',
  port: 8080,
);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
  ]);

  if (!kIsWeb && (Platform.isAndroid || Platform.isIOS)) {
    await _localhostServer.start();
  }

  runApp(const ArenEnglishApp());
}

class ArenEnglishApp extends StatelessWidget {
  const ArenEnglishApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Aren : English',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: const Color(0xFFFFF8F0),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF7C3AED),
          surface: const Color(0xFFFFF8F0),
        ),
      ),
      home: const ArenHybridStage(),
    );
  }
}

class ArenHybridStage extends StatefulWidget {
  const ArenHybridStage({super.key});

  @override
  State<ArenHybridStage> createState() => _ArenHybridStageState();
}

class _ArenHybridStageState extends State<ArenHybridStage>
    with SingleTickerProviderStateMixin {
  InAppWebViewController? _webController;
  late final AnimationController _pulseController;

  double _loadProgress = 0.0;
  bool _isReady = false;
  bool _isNightMode = false;
  String? _loadError;
  DateTime? _lastBackPressed;

  @override
  void initState() {
    super.initState();
    _applySystemChrome(isNight: false);
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  void _applySystemChrome({required bool isNight}) {
    final bgColor =
        isNight ? const Color(0xFF0F0F23) : const Color(0xFFFFF8F0);
    final iconBrightness = isNight ? Brightness.light : Brightness.dark;

    SystemChrome.setSystemUIOverlayStyle(
      SystemUiOverlayStyle(
        statusBarColor: bgColor,
        statusBarIconBrightness: iconBrightness,
        systemNavigationBarColor: bgColor,
        systemNavigationBarIconBrightness: iconBrightness,
      ),
    );
  }

  Future<void> _handleAndroidBack() async {
    final controller = _webController;
    if (controller != null) {
      try {
        final dynamic handledByApp = await controller.evaluateJavascript(
          source:
              '(function(){ if (typeof window.__arenHandleBack === "function") { return window.__arenHandleBack(); } return false; })()',
        );
        if (handledByApp == true || handledByApp == 'true') {
          HapticFeedback.selectionClick();
          return;
        }
      } catch (_) {
        // Lanjut ke fallback double-tap exit
      }
    }

    final now = DateTime.now();
    if (_lastBackPressed == null ||
        now.difference(_lastBackPressed!) > const Duration(seconds: 2)) {
      _lastBackPressed = now;
      HapticFeedback.lightImpact();
      if (!mounted) return;
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            content: const Text(
              'Tekan sekali lagi untuk keluar dari Aren',
              style: TextStyle(fontWeight: FontWeight.w700),
            ),
            behavior: SnackBarBehavior.floating,
            backgroundColor: _isNightMode
                ? const Color(0xFF1B1936)
                : const Color(0xFF2B2533),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
            ),
            duration: const Duration(seconds: 2),
          ),
        );
      return;
    }

    SystemNavigator.pop();
  }

  void _retryLoad() {
    HapticFeedback.lightImpact();
    setState(() {
      _loadError = null;
      _isReady = false;
      _loadProgress = 0.0;
    });
    _webController?.loadUrl(
      urlRequest: URLRequest(
        url: WebUri('http://localhost:8080/index.html'),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bgColor =
        _isNightMode ? const Color(0xFF0F0F23) : const Color(0xFFFFF8F0);

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (bool didPop, Object? result) async {
        if (didPop) return;
        await _handleAndroidBack();
      },
      child: Scaffold(
        backgroundColor: bgColor,
        body: SafeArea(
          child: Stack(
            children: [
              // Layer 1: WebGL Three.js + React + Framer Motion Engine
              InAppWebView(
                initialUrlRequest: URLRequest(
                  url: WebUri('http://localhost:8080/index.html'),
                ),
                initialSettings: InAppWebViewSettings(
                  javaScriptEnabled: true,
                  domStorageEnabled: true,
                  databaseEnabled: true,
                  mediaPlaybackRequiresUserGesture: false,
                  allowsInlineMediaPlayback: true,
                  hardwareAcceleration: true,
                  transparentBackground: true,
                  builtInZoomControls: false,
                  displayZoomControls: false,
                  allowFileAccessFromFileURLs: true,
                  allowUniversalAccessFromFileURLs: true,
                ),
                onWebViewCreated: (controller) {
                  _webController = controller;

                  // Bridge 1: Native Haptics
                  controller.addJavaScriptHandler(
                    handlerName: 'haptic',
                    callback: (args) {
                      final style =
                          args.isNotEmpty ? args.first.toString() : 'light';
                      if (style == 'medium') {
                        HapticFeedback.mediumImpact();
                      } else if (style == 'heavy') {
                        HapticFeedback.heavyImpact();
                      } else {
                        HapticFeedback.lightImpact();
                      }
                      return true;
                    },
                  );

                  // Bridge 2: Sync Day / Night Status Bar
                  controller.addJavaScriptHandler(
                    handlerName: 'setTheme',
                    callback: (args) {
                      final mode =
                          args.isNotEmpty ? args.first.toString() : 'day';
                      final night = mode == 'night';
                      if (mounted && _isNightMode != night) {
                        setState(() => _isNightMode = night);
                        _applySystemChrome(isNight: night);
                      }
                      return true;
                    },
                  );
                },
                onProgressChanged: (controller, progress) {
                  if (!mounted) return;
                  setState(() {
                    _loadProgress = progress / 100.0;
                  });
                },
                onLoadStop: (controller, url) async {
                  if (!mounted) return;
                  await Future<void>.delayed(const Duration(milliseconds: 220));
                  if (!mounted) return;
                  setState(() {
                    _isReady = true;
                    _loadError = null;
                  });
                },
                onReceivedError: (controller, request, error) {
                  if (request.isForMainFrame == true && mounted) {
                    setState(() {
                      _loadError = error.description;
                    });
                  }
                },
                onPermissionRequest: (controller, request) async {
                  if (request.resources
                      .contains(PermissionResourceType.MICROPHONE)) {
                    await Permission.microphone.request();
                  }
                  return PermissionResponse(
                    resources: request.resources,
                    action: PermissionResponseAction.GRANT,
                  );
                },
              ),

              // Layer 2: Animated Clay Splash Screen (hilang mulus saat Three.js siap)
              IgnorePointer(
                ignoring: _isReady && _loadError == null,
                child: AnimatedOpacity(
                  opacity: (_isReady && _loadError == null) ? 0.0 : 1.0,
                  duration: const Duration(milliseconds: 360),
                  curve: Curves.easeOutCubic,
                  child: Container(
                    width: double.infinity,
                    height: double.infinity,
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [
                          Color(0xFFFFF8F0),
                          Color(0xFFEEF2FF),
                          Color(0xFFE0F2FE),
                        ],
                      ),
                    ),
                    child: _loadError != null
                        ? _buildErrorCard()
                        : _buildSplashContent(),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSplashContent() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ScaleTransition(
              scale: Tween<double>(begin: 0.94, end: 1.05).animate(
                CurvedAnimation(
                  parent: _pulseController,
                  curve: Curves.easeInOut,
                ),
              ),
              child: Container(
                width: 88,
                height: 88,
                decoration: BoxDecoration(
                  color: const Color(0xFF7C3AED),
                  borderRadius: BorderRadius.circular(28),
                  border: Border.all(
                    color: const Color(0xFFA78BFA),
                    width: 3,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF7C3AED).withAlpha(80),
                      blurRadius: 24,
                      offset: const Offset(0, 12),
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.explore_rounded,
                  size: 46,
                  color: Colors.white,
                ),
              ),
            ),
            const SizedBox(height: 22),
            const Text(
              'AREN : ENGLISH',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w900,
                letterSpacing: 2.0,
                color: Color(0xFF7C3AED),
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'Menyiapkan Dunia 3D...',
              style: TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w900,
                color: Color(0xFF2B2533),
              ),
            ),
            const SizedBox(height: 18),
            ClipRRect(
              borderRadius: BorderRadius.circular(99),
              child: SizedBox(
                width: 180,
                height: 10,
                child: LinearProgressIndicator(
                  value: _loadProgress > 0.08 ? _loadProgress : null,
                  backgroundColor: const Color(0xFFE2E8F0),
                  valueColor: const AlwaysStoppedAnimation<Color>(
                    Color(0xFF2563EB),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildErrorCard() {
    return Center(
      child: Container(
        margin: const EdgeInsets.all(24),
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(28),
          border: Border.all(color: const Color(0xFFFDE68A), width: 2.5),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF2B2533).withAlpha(24),
              blurRadius: 20,
              offset: const Offset(0, 10),
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: const Color(0xFFFEE2E2),
                borderRadius: BorderRadius.circular(18),
              ),
              child: const Icon(
                Icons.wifi_off_rounded,
                color: Color(0xFFDC2626),
                size: 30,
              ),
            ),
            const SizedBox(height: 14),
            const Text(
              'Gagal Memuat Peta 3D',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w900,
                color: Color(0xFF2B2533),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              _loadError ?? 'Terjadi gangguan saat membuka mesin aplikasi.',
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 13,
                color: Color(0xFF655E70),
              ),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: FilledButton.icon(
                onPressed: _retryLoad,
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF2563EB),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
                icon: const Icon(Icons.refresh_rounded),
                label: const Text(
                  'Coba Muat Ulang',
                  style: TextStyle(fontWeight: FontWeight.w800),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
