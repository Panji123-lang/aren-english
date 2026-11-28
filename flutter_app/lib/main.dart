import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_inappwebview/flutter_inappwebview.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:shared_preferences/shared_preferences.dart';

const String kOfflineWebUrl = 'http://localhost:8080/index.html';
const String kOtaUrlPrefKey = 'aren_ota_web_url_v1';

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
  final AudioPlayer _audioPlayer = AudioPlayer();
  final FlutterTts _flutterTts = FlutterTts();

  String _savedOtaUrl = '';
  String? _activeUrl;
  double _loadProgress = 0.0;
  bool _isReady = false;
  bool _isNightMode = false;
  String? _loadError;
  DateTime? _lastBackPressed;

  @override
  void initState() {
    super.initState();
    _applySystemChrome(isNight: false);
    _initNativeAudio();
    _resolveInitialUrl();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);
  }

  Future<bool> _isUrlReachable(String rawUrl) async {
    final trimmed = rawUrl.trim();
    if (trimmed.isEmpty) return false;
    final client = HttpClient()
      ..connectionTimeout = const Duration(seconds: 3);
    try {
      final uri = Uri.parse(trimmed);
      final req = await client.getUrl(uri).timeout(const Duration(seconds: 3));
      final res = await req.close().timeout(const Duration(seconds: 3));
      return res.statusCode >= 200 && res.statusCode < 400;
    } catch (_) {
      return false;
    } finally {
      client.close(force: true);
    }
  }

  Future<void> _resolveInitialUrl() async {
    String saved = '';
    try {
      final prefs = await SharedPreferences.getInstance();
      saved = (prefs.getString(kOtaUrlPrefKey) ?? '').trim();
    } catch (_) {
      saved = '';
    }

    String target = kOfflineWebUrl;
    if (saved.isNotEmpty && await _isUrlReachable(saved)) {
      target = saved;
    }

    if (!mounted) return;
    setState(() {
      _savedOtaUrl = saved;
      _activeUrl = target;
    });
  }

  Future<void> _initNativeAudio() async {
    try {
      await _flutterTts.setLanguage('en-US');
      await _flutterTts.setVolume(1.0);
      await _flutterTts.setPitch(1.0);
      await _flutterTts.awaitSpeakCompletion(true);
    } catch (_) {
      // Abaikan jika engine TTS belum siap saat startup
    }
  }

  Future<bool> _playBytesAndWait(Uint8List bytes, double speed) async {
    await _flutterTts.stop();
    await _audioPlayer.stop();
    await _audioPlayer.setVolume(1.0);
    await _audioPlayer.setPlaybackRate(speed.clamp(0.5, 1.5));

    final completer = Completer<bool>();
    final sub = _audioPlayer.onPlayerComplete.listen((_) {
      if (!completer.isCompleted) completer.complete(true);
    });

    try {
      await _audioPlayer.play(BytesSource(bytes));
      return await completer.future.timeout(
        const Duration(seconds: 14),
        onTimeout: () => true,
      );
    } catch (_) {
      return false;
    } finally {
      await sub.cancel();
    }
  }

  Future<bool> _speakNativeAndWait(
    String text,
    String lang,
    double speed,
  ) async {
    await _audioPlayer.stop();
    await _flutterTts.stop();
    try {
      await _flutterTts.setLanguage(lang);
      await _flutterTts.setVolume(1.0);
      await _flutterTts.setSpeechRate((speed * 0.48).clamp(0.25, 0.72));
      await _flutterTts.speak(text).timeout(
            const Duration(seconds: 12),
            onTimeout: () => null,
          );
      return true;
    } catch (_) {
      return false;
    }
  }

  @override
  void dispose() {
    _pulseController.dispose();
    _audioPlayer.dispose();
    _flutterTts.stop();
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

  void _loadTargetUrl(String target) {
    setState(() {
      _loadError = null;
      _isReady = false;
      _loadProgress = 0.0;
      _activeUrl = target;
    });
    _webController?.loadUrl(
      urlRequest: URLRequest(url: WebUri(target)),
    );
  }

  void _retryLoad() {
    HapticFeedback.lightImpact();
    _loadTargetUrl(_activeUrl ?? kOfflineWebUrl);
  }

  void _fallbackToOffline() {
    HapticFeedback.lightImpact();
    _loadTargetUrl(kOfflineWebUrl);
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
              if (_activeUrl != null)
                InAppWebView(
                  initialUrlRequest: URLRequest(
                    url: WebUri(_activeUrl!),
                  ),
                  initialSettings: InAppWebViewSettings(
                    javaScriptEnabled: true,
                    domStorageEnabled: true,
                    databaseEnabled: true,
                    cacheEnabled: true,
                    cacheMode: CacheMode.LOAD_DEFAULT,
                    mixedContentMode:
                        MixedContentMode.MIXED_CONTENT_ALWAYS_ALLOW,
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

                    controller.addJavaScriptHandler(
                      handlerName: 'playAudioBase64',
                      callback: (args) async {
                        final payload = args.isNotEmpty && args.first is Map
                            ? args.first as Map<dynamic, dynamic>
                            : <dynamic, dynamic>{};
                        final b64 = (payload['base64'] ?? '').toString();
                        final rate = double.tryParse(
                              (payload['rate'] ?? '1.0').toString(),
                            ) ??
                            1.0;
                        if (b64.isEmpty) return false;
                        final bytes = base64Decode(b64);
                        return _playBytesAndWait(bytes, rate);
                      },
                    );

                    controller.addJavaScriptHandler(
                      handlerName: 'speakNativeTts',
                      callback: (args) async {
                        final payload = args.isNotEmpty && args.first is Map
                            ? args.first as Map<dynamic, dynamic>
                            : <dynamic, dynamic>{};
                        final text = (payload['text'] ?? '').toString().trim();
                        final lang = (payload['lang'] ?? 'en-US').toString();
                        final rate = double.tryParse(
                              (payload['rate'] ?? '1.0').toString(),
                            ) ??
                            1.0;
                        if (text.isEmpty) return false;
                        return _speakNativeAndWait(text, lang, rate);
                      },
                    );

                    controller.addJavaScriptHandler(
                      handlerName: 'stopNativeAudio',
                      callback: (_) async {
                        await _audioPlayer.stop();
                        await _flutterTts.stop();
                        return true;
                      },
                    );

                    // Bridge 6: Baca status OTA Web URL
                    controller.addJavaScriptHandler(
                      handlerName: 'getOtaConfig',
                      callback: (_) {
                        return {
                          'otaUrl': _savedOtaUrl,
                          'activeUrl': _activeUrl ?? kOfflineWebUrl,
                          'isLive': (_activeUrl ?? kOfflineWebUrl) !=
                              kOfflineWebUrl,
                        };
                      },
                    );

                    // Bridge 7: Simpan & langsung muat URL OTA (Vercel / Termux / Offline)
                    controller.addJavaScriptHandler(
                      handlerName: 'setOtaUrl',
                      callback: (args) async {
                        final raw =
                            args.isNotEmpty ? args.first.toString().trim() : '';
                        final prefs = await SharedPreferences.getInstance();
                        await prefs.setString(kOtaUrlPrefKey, raw);

                        if (raw.isEmpty) {
                          if (mounted) {
                            setState(() => _savedOtaUrl = '');
                            _loadTargetUrl(kOfflineWebUrl);
                          }
                          return {'ok': true, 'mode': 'offline'};
                        }

                        final reachable = await _isUrlReachable(raw);
                        if (!reachable) {
                          return {
                            'ok': false,
                            'error':
                                'URL tidak merespons. Pastikan alamat benar atau server Termux menyala.',
                          };
                        }

                        if (mounted) {
                          setState(() => _savedOtaUrl = raw);
                          _loadTargetUrl(raw);
                        }
                        return {'ok': true, 'mode': 'live'};
                      },
                    );

                    // Bridge 8: Cek & paksa muat ulang update terbaru
                    controller.addJavaScriptHandler(
                      handlerName: 'forceRefreshOta',
                      callback: (_) async {
                        await InAppWebViewController.clearAllCache();
                        await controller.reload();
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
                    await Future<void>.delayed(
                      const Duration(milliseconds: 220),
                    );
                    if (!mounted) return;
                    setState(() {
                      _isReady = true;
                      _loadError = null;
                    });
                  },
                  onReceivedError: (controller, request, error) {
                    if (request.isForMainFrame == true && mounted) {
                      if (_activeUrl != kOfflineWebUrl) {
                        _fallbackToOffline();
                        return;
                      }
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
            const SizedBox(height: 10),
            SizedBox(
              width: double.infinity,
              height: 46,
              child: OutlinedButton(
                onPressed: _fallbackToOffline,
                style: OutlinedButton.styleFrom(
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
                child: const Text(
                  'Buka Mode Offline APK',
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
